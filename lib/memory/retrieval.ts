/**
 * Retrieval pipeline: hybrid search → rerank → token-budget-aware injection.
 *
 *  1. Vector search semantic memory (active only) scoped to the vertical,
 *     optionally filtered by category (structured filter).
 *  2. Rerank by a blend of similarity, live (decayed) confidence, and reflective
 *     salience — so useful, trusted, fresh memories rise.
 *  3. Greedily pack the highest-value memories into a token budget, maximizing
 *     information-per-token.
 *  4. Record the retrieval in reflective memory.
 */
import { query, toVector, toISO } from "../db";
import { embed } from "../qwen/embeddings";
import { decayedConfidence } from "./decay";
import { recordRetrieval, getSalience } from "./reflective";
import type { ScoredMemory } from "./types";

interface RawScored {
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
  similarity: number;
}

export interface RetrieveOptions {
  category?: string;
  /** rough token budget for injected memories */
  tokenBudget?: number;
  /** how many candidates to pull before reranking */
  candidateLimit?: number;
  /** weights for the rerank blend */
  weights?: { similarity: number; confidence: number; salience: number };
  /** point-in-time retrieval for the Time Machine (defaults to now) */
  asOf?: Date;
  /** skip writing to reflective memory (e.g. counterfactual/preview) */
  noReflect?: boolean;
}

// ~4 chars per token heuristic; good enough for budgeting.
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

const DEFAULT_WEIGHTS = { similarity: 0.5, confidence: 0.35, salience: 0.15 };

/**
 * Retrieve the most valuable memories for a query, packed to a token budget.
 */
export async function retrieve(
  verticalId: string,
  queryText: string,
  opts: RetrieveOptions = {},
): Promise<ScoredMemory[]> {
  const tokenBudget = opts.tokenBudget ?? 600;
  const candidateLimit = opts.candidateLimit ?? 30;
  const weights = opts.weights ?? DEFAULT_WEIGHTS;
  const now = opts.asOf ?? new Date();
  const embedding = await embed(queryText);

  // 1. Hybrid search: vector + structured filters (vertical, category, active).
  //    For point-in-time (Time Machine) we exclude memories created after asOf.
  const params: unknown[] = [toVector(embedding), verticalId];
  let sql = `
    SELECT *, 1 - (embedding <=> $1::vector) AS similarity
      FROM semantic_memory
     WHERE vertical = $2
       AND archived = false
       AND superseded_by IS NULL`;
  if (opts.category) {
    params.push(opts.category);
    sql += ` AND category = $${params.length}`;
  }
  if (opts.asOf) {
    params.push(now.toISOString());
    sql += ` AND created_at <= $${params.length}`;
  }
  params.push(candidateLimit);
  sql += ` ORDER BY embedding <=> $1::vector LIMIT $${params.length}`;

  const res = await query<RawScored>(sql, params);
  const rows = res.rows;
  if (rows.length === 0) return [];

  // 2. Rerank: blend similarity, decayed confidence, salience.
  const salience = await getSalience(
    "semantic",
    rows.map((r) => r.id),
  );

  const scored: ScoredMemory[] = rows.map((r) => {
    const confNow = decayedConfidence(
      r.vertical,
      r.category,
      Number(r.confidence),
      r.last_reinforced,
      r.pinned,
      now,
    );
    const sal = salience.get(r.id)?.salience ?? 0;
    const sim = Number(r.similarity);
    const score =
      weights.similarity * sim +
      weights.confidence * confNow +
      weights.salience * sal;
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
      confidenceNow: confNow,
      similarity: sim,
      salience: sal,
      score,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  // 3. Token-budget packing: take highest-scoring until budget exhausted.
  const selected: ScoredMemory[] = [];
  let used = 0;
  for (const m of scored) {
    const cost = estimateTokens(m.statement);
    if (used + cost > tokenBudget && selected.length > 0) continue;
    selected.push(m);
    used += cost;
    if (used >= tokenBudget) break;
  }

  // 4. Reflect: record what we retrieved (unless previewing/counterfactual).
  if (!opts.noReflect) {
    await recordRetrieval(
      verticalId,
      "semantic",
      selected.map((m) => m.id),
    );
  }

  return selected;
}

/** Render selected memories as a compact context block for prompt injection. */
export function toContextBlock(memories: ScoredMemory[]): string {
  if (memories.length === 0) return "(no relevant memories)";
  return memories
    .map(
      (m) =>
        `- [${m.category}] ${m.statement} (confidence ${(m.confidenceNow * 100).toFixed(0)}%)`,
    )
    .join("\n");
}
