/**
 * Layer 2: Semantic memory — extracted facts/preferences with decay.
 *
 * Extraction: run the vertical's extractionPrompt over episode text, get facts,
 * embed each, and route through the reconciler (insert / reinforce / supersede).
 */
import { query, toVector, toISO } from "../db";
import { chatJSON } from "../qwen/client";
import { embed } from "../qwen/embeddings";
import { getVertical } from "../vertical/registry";
import {
  ARCHIVE_THRESHOLD,
  decayedConfidence,
  reinforcedConfidence,
} from "./decay";
import {
  logContradiction,
  reconcile,
} from "./reconciler";
import type { SemanticMemory } from "./types";

interface RawSemantic {
  id: string;
  vertical: string;
  statement: string;
  category: string;
  confidence: number;
  confidence_initial: number;
  last_reinforced: string;
  source_episode_ids: string[];
  superseded_by: string | null;
  pinned: boolean;
  archived: boolean;
  created_at: string;
  metadata: Record<string, unknown>;
}

function map(r: RawSemantic): SemanticMemory {
  return {
    id: r.id,
    vertical: r.vertical,
    statement: r.statement,
    category: r.category,
    confidence: Number(r.confidence),
    confidenceInitial: Number(r.confidence_initial),
    lastReinforced: toISO(r.last_reinforced),
    sourceEpisodeIds: r.source_episode_ids ?? [],
    supersededBy: r.superseded_by,
    pinned: r.pinned,
    archived: r.archived,
    createdAt: toISO(r.created_at),
    metadata: r.metadata ?? {},
  };
}

export interface ExtractedFact {
  statement: string;
  category: string;
  confidence: number;
}

/** Run the vertical's extraction prompt over arbitrary text. */
export async function extractFacts(
  verticalId: string,
  text: string,
): Promise<ExtractedFact[]> {
  const v = getVertical(verticalId);
  const out = await chatJSON<{ facts: ExtractedFact[] }>(
    [
      { role: "system", content: v.extractionPrompt },
      { role: "user", content: text },
    ],
    { temperature: 0.1 },
  );
  const valid = new Set(v.semanticCategories.map((c) => c.id));
  return (out.facts ?? []).filter(
    (f) => f.statement && valid.has(f.category),
  );
}

/** Insert a brand-new semantic memory. */
async function insert(
  verticalId: string,
  fact: ExtractedFact,
  embedding: number[],
  sourceEpisodeIds: string[],
  createdAt?: string | Date,
): Promise<SemanticMemory> {
  const conf = Math.max(0, Math.min(1, fact.confidence ?? 0.7));
  const res = await query<RawSemantic>(
    `INSERT INTO semantic_memory
       (vertical, statement, category, confidence, confidence_initial,
        source_episode_ids, embedding, last_reinforced, created_at)
     VALUES ($1,$2,$3,$4,$4,$5,$6::vector,COALESCE($7,now()),COALESCE($7,now()))
     RETURNING *`,
    [
      verticalId,
      fact.statement,
      fact.category,
      conf,
      sourceEpisodeIds,
      toVector(embedding),
      createdAt ? new Date(createdAt).toISOString() : null,
    ],
  );
  return map(res.rows[0]);
}

/** Reinforce an existing memory: bump confidence, reset decay clock. */
export async function reinforce(
  id: string,
  boost = 0.25,
): Promise<SemanticMemory> {
  const cur = await getById(id);
  if (!cur) throw new Error(`Semantic memory ${id} not found`);
  const decayed = decayedConfidence(
    cur.vertical,
    cur.category,
    cur.confidence,
    cur.lastReinforced,
    cur.pinned,
  );
  const next = reinforcedConfidence(decayed, boost);
  const res = await query<RawSemantic>(
    `UPDATE semantic_memory
        SET confidence=$1, last_reinforced=now(), archived=false
      WHERE id=$2 RETURNING *`,
    [next, id],
  );
  return map(res.rows[0]);
}

export async function getById(id: string): Promise<SemanticMemory | null> {
  const res = await query<RawSemantic>(`SELECT * FROM semantic_memory WHERE id=$1`, [id]);
  return res.rows[0] ? map(res.rows[0]) : null;
}

export interface RememberResult {
  inserted: SemanticMemory[];
  reinforced: string[];
  superseded: Array<{ olderId: string; newerId: string }>;
}

/**
 * The main write path: extract facts from text and reconcile each into memory.
 * `createdAt` lets seed scripts backdate facts to build a decay history.
 */
export async function remember(
  verticalId: string,
  text: string,
  sourceEpisodeIds: string[] = [],
  createdAt?: string | Date,
): Promise<RememberResult> {
  const facts = await extractFacts(verticalId, text);
  const result: RememberResult = { inserted: [], reinforced: [], superseded: [] };

  for (const fact of facts) {
    const embedding = await embed(fact.statement);
    const decision = await reconcile(verticalId, fact.category, fact.statement, embedding);

    if (decision.action === "reinforce" && decision.existingId) {
      await reinforce(decision.existingId);
      result.reinforced.push(decision.existingId);
    } else if (decision.action === "supersede" && decision.existingId) {
      // Newer wins by default: insert new, supersede old, log to inbox.
      const created = await insert(verticalId, fact, embedding, sourceEpisodeIds, createdAt);
      await query(`UPDATE semantic_memory SET superseded_by=$1 WHERE id=$2`, [
        created.id,
        decision.existingId,
      ]);
      await logContradiction(
        verticalId,
        decision.existingId,
        created.id,
        decision.similarity ?? null,
        decision.reason ?? null,
      );
      result.inserted.push(created);
      result.superseded.push({ olderId: decision.existingId, newerId: created.id });
    } else {
      const created = await insert(verticalId, fact, embedding, sourceEpisodeIds, createdAt);
      result.inserted.push(created);
    }
  }
  return result;
}

/** Active (not archived, not superseded) memories for a vertical. */
export async function getActive(
  verticalId: string,
  category?: string,
): Promise<SemanticMemory[]> {
  const res = category
    ? await query<RawSemantic>(
        `SELECT * FROM semantic_memory
          WHERE vertical=$1 AND category=$2 AND archived=false AND superseded_by IS NULL
          ORDER BY last_reinforced DESC`,
        [verticalId, category],
      )
    : await query<RawSemantic>(
        `SELECT * FROM semantic_memory
          WHERE vertical=$1 AND archived=false AND superseded_by IS NULL
          ORDER BY last_reinforced DESC`,
        [verticalId],
      );
  return res.rows.map(map);
}

/** All memories incl. archived/superseded (for the inspector / time machine). */
export async function getAll(verticalId: string): Promise<SemanticMemory[]> {
  const res = await query<RawSemantic>(
    `SELECT * FROM semantic_memory WHERE vertical=$1 ORDER BY created_at DESC`,
    [verticalId],
  );
  return res.rows.map(map);
}

export async function setPinned(id: string, pinned: boolean): Promise<void> {
  await query(`UPDATE semantic_memory SET pinned=$1 WHERE id=$2`, [pinned, id]);
}

/** Manually delete a memory (hard delete — used by the manual edit UI). */
export async function deleteMemory(id: string): Promise<void> {
  await query(`UPDATE semantic_memory SET superseded_by=NULL WHERE superseded_by=$1`, [id]);
  await query(`DELETE FROM semantic_memory WHERE id=$1`, [id]);
}

/** Manually edit a memory's statement (re-embeds for retrieval). */
export async function updateStatement(id: string, statement: string): Promise<SemanticMemory> {
  const embedding = await embed(statement);
  const res = await query<RawSemantic>(
    `UPDATE semantic_memory SET statement=$1, embedding=$2::vector WHERE id=$3 RETURNING *`,
    [statement, toVector(embedding), id],
  );
  return map(res.rows[0]);
}

/** Archive (forget) or restore a memory without deleting it. */
export async function setArchived(id: string, archived: boolean): Promise<void> {
  await query(`UPDATE semantic_memory SET archived=$1 WHERE id=$2`, [archived, id]);
}

/** Directly insert a memory (used by import — bypasses extraction/reconciler). */
export async function importMemory(
  verticalId: string,
  fact: { statement: string; category: string; confidence?: number; pinned?: boolean },
): Promise<SemanticMemory> {
  const created = await insert(
    verticalId,
    { statement: fact.statement, category: fact.category, confidence: fact.confidence ?? 0.7 },
    await embed(fact.statement),
    [],
  );
  if (fact.pinned) await setPinned(created.id, true);
  return created;
}

/**
 * Forgetting daemon: recompute live confidence for every active memory and
 * archive those below threshold (unless pinned). Archived ≠ deleted.
 * Returns the ids archived.
 */
export async function runForgettingDaemon(verticalId: string): Promise<string[]> {
  const active = await getActive(verticalId);
  const now = new Date();
  const archived: string[] = [];
  for (const m of active) {
    if (m.pinned) continue;
    const live = decayedConfidence(
      m.vertical,
      m.category,
      m.confidence,
      m.lastReinforced,
      m.pinned,
      now,
    );
    if (live < ARCHIVE_THRESHOLD) {
      await query(`UPDATE semantic_memory SET archived=true WHERE id=$1`, [m.id]);
      archived.push(m.id);
    }
  }
  return archived;
}

/** Memories at risk of being forgotten soon (for the forgetting-preview UI). */
export async function getForgettingCandidates(
  verticalId: string,
  warnThreshold = 0.3,
): Promise<Array<SemanticMemory & { confidenceNow: number }>> {
  const active = await getActive(verticalId);
  const now = new Date();
  return active
    .filter((m) => !m.pinned)
    .map((m) => ({
      ...m,
      confidenceNow: decayedConfidence(
        m.vertical,
        m.category,
        m.confidence,
        m.lastReinforced,
        m.pinned,
        now,
      ),
    }))
    .filter((m) => m.confidenceNow < warnThreshold)
    .sort((a, b) => a.confidenceNow - b.confidenceNow);
}
