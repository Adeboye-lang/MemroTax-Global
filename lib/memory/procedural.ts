/**
 * Layer 3: Procedural memory — learned "how to help this user" patterns.
 * Reinforced on success, weakened on failure via success/attempt counts.
 */
import { query, toVector, toISONullable } from "../db";
import { chatJSON } from "../qwen/client";
import { embed } from "../qwen/embeddings";
import { getVertical } from "../vertical/registry";
import type { ProceduralMemory } from "./types";

interface RawProcedural {
  id: string;
  vertical: string;
  trigger_pattern: string;
  action_pattern: string;
  success_count: number;
  attempt_count: number;
  last_used: string | null;
}

function map(r: RawProcedural): ProceduralMemory {
  const attempts = Number(r.attempt_count);
  return {
    id: r.id,
    vertical: r.vertical,
    triggerPattern: r.trigger_pattern,
    actionPattern: r.action_pattern,
    successCount: Number(r.success_count),
    attemptCount: attempts,
    successRate: attempts > 0 ? Number(r.success_count) / attempts : 0,
    lastUsed: toISONullable(r.last_used),
  };
}

/** Extract procedural patterns from episodes (which include outcomes). */
export async function extractPatterns(
  verticalId: string,
  episodesText: string,
): Promise<Array<{ trigger_pattern: string; action_pattern: string }>> {
  const v = getVertical(verticalId);
  const out = await chatJSON<{
    patterns: Array<{ trigger_pattern: string; action_pattern: string }>;
  }>(
    [
      { role: "system", content: v.proceduralPrompt },
      { role: "user", content: episodesText },
    ],
    { temperature: 0.2 },
  );
  return (out.patterns ?? []).filter((p) => p.trigger_pattern && p.action_pattern);
}

export async function learnPattern(
  verticalId: string,
  triggerPattern: string,
  actionPattern: string,
): Promise<ProceduralMemory> {
  const embedding = await embed(`${triggerPattern} -> ${actionPattern}`);
  const res = await query<RawProcedural>(
    `INSERT INTO procedural_memory (vertical, trigger_pattern, action_pattern, embedding)
     VALUES ($1,$2,$3,$4::vector) RETURNING *`,
    [verticalId, triggerPattern, actionPattern, toVector(embedding)],
  );
  return map(res.rows[0]);
}

/** Record a use of a pattern; success bumps success_count. */
export async function reinforcePattern(
  id: string,
  success: boolean,
): Promise<ProceduralMemory> {
  const res = await query<RawProcedural>(
    `UPDATE procedural_memory
        SET attempt_count = attempt_count + 1,
            success_count = success_count + $2,
            last_used = now()
      WHERE id=$1 RETURNING *`,
    [id, success ? 1 : 0],
  );
  return map(res.rows[0]);
}

/** Best-matching patterns for a situation, ranked by similarity × success rate. */
export async function matchPatterns(
  verticalId: string,
  situation: string,
  limit = 3,
): Promise<ProceduralMemory[]> {
  const embedding = await embed(situation);
  const res = await query<RawProcedural>(
    `SELECT * FROM procedural_memory
      WHERE vertical=$1
      ORDER BY embedding <=> $2::vector
      LIMIT $3`,
    [verticalId, toVector(embedding), limit],
  );
  return res.rows.map(map);
}

export async function getAllPatterns(verticalId: string): Promise<ProceduralMemory[]> {
  const res = await query<RawProcedural>(
    `SELECT * FROM procedural_memory WHERE vertical=$1 ORDER BY last_used DESC NULLS LAST`,
    [verticalId],
  );
  return res.rows.map(map);
}
