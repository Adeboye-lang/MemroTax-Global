/**
 * Layer 1: Episodic memory — raw, immutable, timestamped interaction logs.
 * Cheap to write; the source-of-truth for the derived layers.
 */
import { query, toVector, toISO } from "../db";
import { embed } from "../qwen/embeddings";
import type { Episode } from "./types";

interface RawEpisode {
  id: string;
  vertical: string;
  session_id: string;
  created_at: string;
  type: string;
  content: string;
  outcome: string | null;
  metadata: Record<string, unknown>;
}

function map(r: RawEpisode): Episode {
  return {
    id: r.id,
    vertical: r.vertical,
    sessionId: r.session_id,
    createdAt: toISO(r.created_at),
    type: r.type,
    content: r.content,
    outcome: r.outcome,
    metadata: r.metadata ?? {},
  };
}

export interface LogEpisodeInput {
  vertical: string;
  sessionId: string;
  type: string; // user_message | agent_output | event | outcome
  content: string;
  outcome?: string | null;
  metadata?: Record<string, unknown>;
  /** override the timestamp (used by seed scripts to backdate history) */
  createdAt?: string | Date;
}

/** Log a single episode. Embeds the content for later semantic retrieval. */
export async function logEpisode(input: LogEpisodeInput): Promise<Episode> {
  const embedding = await embed(input.content);
  const res = await query<RawEpisode>(
    `INSERT INTO episodic_memory
       (vertical, session_id, type, content, outcome, embedding, metadata, created_at)
     VALUES ($1,$2,$3,$4,$5,$6::vector,$7,COALESCE($8, now()))
     RETURNING *`,
    [
      input.vertical,
      input.sessionId,
      input.type,
      input.content,
      input.outcome ?? null,
      toVector(embedding),
      JSON.stringify(input.metadata ?? {}),
      input.createdAt ? new Date(input.createdAt).toISOString() : null,
    ],
  );
  return map(res.rows[0]);
}

/** All episodes for a session, oldest first. */
export async function getSessionEpisodes(
  vertical: string,
  sessionId: string,
): Promise<Episode[]> {
  const res = await query<RawEpisode>(
    `SELECT * FROM episodic_memory
      WHERE vertical = $1 AND session_id = $2
      ORDER BY created_at ASC`,
    [vertical, sessionId],
  );
  return res.rows.map(map);
}

/** Recent episodes for a vertical, newest first. */
export async function getRecentEpisodes(
  vertical: string,
  limit = 50,
): Promise<Episode[]> {
  const res = await query<RawEpisode>(
    `SELECT * FROM episodic_memory
      WHERE vertical = $1
      ORDER BY created_at DESC
      LIMIT $2`,
    [vertical, limit],
  );
  return res.rows.map(map);
}
