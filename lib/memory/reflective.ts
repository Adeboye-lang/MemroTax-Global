/**
 * Layer 4: Reflective memory — meta-memory on which retrievals helped.
 * Boosts the salience of frequently-useful memories during reranking.
 */
import { query } from "../db";
import type { MemoryLayer } from "./types";

/** Record that a set of memories were retrieved (bumps retrieval_count). */
export async function recordRetrieval(
  vertical: string,
  layer: MemoryLayer,
  memoryIds: string[],
): Promise<void> {
  for (const id of memoryIds) {
    await query(
      `INSERT INTO reflective_memory (memory_id, memory_layer, vertical, retrieval_count, last_retrieved)
       VALUES ($1,$2,$3,1,now())
       ON CONFLICT (memory_id, memory_layer)
       DO UPDATE SET retrieval_count = reflective_memory.retrieval_count + 1,
                     last_retrieved = now()`,
      [id, layer, vertical],
    );
  }
}

/** Mark a memory as having been helpful (user clicked "Why?" / confirmed). */
export async function markHelpful(
  vertical: string,
  layer: MemoryLayer,
  memoryId: string,
): Promise<void> {
  await query(
    `INSERT INTO reflective_memory (memory_id, memory_layer, vertical, helpful_count, last_retrieved)
     VALUES ($1,$2,$3,1,now())
     ON CONFLICT (memory_id, memory_layer)
     DO UPDATE SET helpful_count = reflective_memory.helpful_count + 1`,
    [memoryId, layer, vertical],
  );
}

export interface Salience {
  retrievalCount: number;
  helpfulCount: number;
  /** 0..1 salience boost from reflective stats */
  salience: number;
}

/** Salience lookup for a batch of memory ids (semantic layer). */
export async function getSalience(
  layer: MemoryLayer,
  memoryIds: string[],
): Promise<Map<string, Salience>> {
  const out = new Map<string, Salience>();
  if (memoryIds.length === 0) return out;
  const res = await query<{
    memory_id: string;
    retrieval_count: number;
    helpful_count: number;
  }>(
    `SELECT memory_id, retrieval_count, helpful_count
       FROM reflective_memory
      WHERE memory_layer=$1 AND memory_id = ANY($2::uuid[])`,
    [layer, memoryIds],
  );
  for (const r of res.rows) {
    const retrieval = Number(r.retrieval_count);
    const helpful = Number(r.helpful_count);
    // Diminishing-returns boost; helpful retrievals count double.
    const salience = 1 - Math.exp(-(retrieval + helpful * 2) / 5);
    out.set(r.memory_id, {
      retrievalCount: retrieval,
      helpfulCount: helpful,
      salience,
    });
  }
  return out;
}
