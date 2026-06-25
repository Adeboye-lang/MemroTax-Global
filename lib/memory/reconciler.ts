/**
 * Contradiction reconciler.
 *
 * When a new semantic fact arrives we look for near-duplicate / conflicting
 * existing facts (cosine similarity) and ask an LLM judge to classify the pair:
 *   - duplicate    → reinforce the existing memory, don't insert a new row
 *   - contradiction → newer wins by DEFAULT (old.superseded_by = new) but the
 *                     conflict is logged to the contradiction inbox, never
 *                     silently overwritten — the user can revert.
 *   - distinct     → keep both
 */
import { query, toVector } from "../db";
import { chatJSON } from "../qwen/client";

// Recall gate for "worth judging". Kept moderate because the LLM judge is the
// precision gate — paraphrased contradictions about the same attribute often
// embed in the 0.7–0.85 range, so a high threshold silently misses real conflicts.
const SIMILARITY_THRESHOLD = 0.74;

export type JudgeVerdict = "duplicate" | "contradiction" | "distinct";

interface CandidateRow {
  id: string;
  statement: string;
  category: string;
  similarity: number;
}

/** Find existing active memories similar to a candidate statement. */
export async function findSimilar(
  vertical: string,
  category: string,
  embedding: number[],
  limit = 5,
): Promise<CandidateRow[]> {
  const res = await query<CandidateRow>(
    `SELECT id, statement, category,
            1 - (embedding <=> $1::vector) AS similarity
       FROM semantic_memory
      WHERE vertical = $2
        AND category = $3
        AND archived = false
        AND superseded_by IS NULL
      ORDER BY embedding <=> $1::vector
      LIMIT $4`,
    [toVector(embedding), vertical, category, limit],
  );
  return res.rows.map((r) => ({ ...r, similarity: Number(r.similarity) }));
}

/** Ask Qwen whether two statements duplicate, contradict, or are distinct. */
export async function judge(
  existing: string,
  incoming: string,
): Promise<{ verdict: JudgeVerdict; reason: string }> {
  const out = await chatJSON<{ verdict: JudgeVerdict; reason: string }>(
    [
      {
        role: "system",
        content:
          "You compare two statements about the same user. Decide if the NEW statement is a 'duplicate' (same meaning), a 'contradiction' (cannot both be true), or 'distinct' (compatible, different info). Return JSON: {\"verdict\":\"duplicate|contradiction|distinct\",\"reason\":string}.",
      },
      {
        role: "user",
        content: `EXISTING: ${existing}\nNEW: ${incoming}`,
      },
    ],
    { temperature: 0 },
  );
  return { verdict: out.verdict, reason: out.reason ?? "" };
}

export interface ReconcileResult {
  action: "insert" | "reinforce" | "supersede";
  /** the existing memory id involved, if any */
  existingId?: string;
  verdict?: JudgeVerdict;
  reason?: string;
  similarity?: number;
}

/**
 * Decide what to do with an incoming fact relative to existing memory.
 * Does NOT write the new row itself (semantic.ts owns inserts) — it returns the
 * decision and performs the side effects on EXISTING rows (reinforce/supersede)
 * and logs contradictions.
 */
export async function reconcile(
  vertical: string,
  category: string,
  statement: string,
  embedding: number[],
): Promise<ReconcileResult> {
  const similar = await findSimilar(vertical, category, embedding);
  const top = similar[0];
  if (!top || top.similarity < SIMILARITY_THRESHOLD) {
    return { action: "insert" };
  }

  const { verdict, reason } = await judge(top.statement, statement);

  if (verdict === "duplicate") {
    return {
      action: "reinforce",
      existingId: top.id,
      verdict,
      reason,
      similarity: top.similarity,
    };
  }

  if (verdict === "contradiction") {
    return {
      action: "supersede",
      existingId: top.id,
      verdict,
      reason,
      similarity: top.similarity,
    };
  }

  return { action: "insert", verdict, reason, similarity: top.similarity };
}

/** Record a conflict in the inbox (newer wins by default; surfaced for review). */
export async function logContradiction(
  vertical: string,
  olderId: string,
  newerId: string,
  similarity: number | null,
  reason: string | null,
): Promise<void> {
  await query(
    `INSERT INTO contradictions (vertical, memory_id_a, memory_id_b, similarity, judge_reason, resolution)
     VALUES ($1,$2,$3,$4,$5,'newer_wins')`,
    [vertical, olderId, newerId, similarity, reason],
  );
}

export async function listOpenContradictions(vertical?: string) {
  const res = vertical
    ? await query(
        `SELECT * FROM contradictions WHERE status='unresolved' AND vertical=$1 ORDER BY created_at DESC`,
        [vertical],
      )
    : await query(
        `SELECT * FROM contradictions WHERE status='unresolved' ORDER BY created_at DESC`,
      );
  return res.rows;
}

/**
 * Resolve a contradiction from the inbox.
 *   newer_wins → older.superseded_by = newer (default, already applied)
 *   older_wins → revert: older active, newer.superseded_by = older
 *   both_kept  → both active, none superseded
 */
export async function resolveContradiction(
  id: string,
  resolution: "newer_wins" | "older_wins" | "both_kept",
): Promise<void> {
  const res = await query<{ memory_id_a: string; memory_id_b: string }>(
    `SELECT memory_id_a, memory_id_b FROM contradictions WHERE id=$1`,
    [id],
  );
  const row = res.rows[0];
  if (!row) throw new Error(`Contradiction ${id} not found`);
  const older = row.memory_id_a;
  const newer = row.memory_id_b;

  if (resolution === "newer_wins") {
    await query(`UPDATE semantic_memory SET superseded_by=$1 WHERE id=$2`, [newer, older]);
    await query(`UPDATE semantic_memory SET superseded_by=NULL WHERE id=$1`, [newer]);
  } else if (resolution === "older_wins") {
    await query(`UPDATE semantic_memory SET superseded_by=$1 WHERE id=$2`, [older, newer]);
    await query(`UPDATE semantic_memory SET superseded_by=NULL WHERE id=$1`, [older]);
  } else {
    await query(
      `UPDATE semantic_memory SET superseded_by=NULL WHERE id IN ($1,$2)`,
      [older, newer],
    );
  }

  await query(
    `UPDATE contradictions SET status='resolved', resolution=$1, resolved_at=now() WHERE id=$2`,
    [resolution, id],
  );
}
