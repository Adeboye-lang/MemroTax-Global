/**
 * Provenance tracking — every agent output records the memories that
 * contributed. Powers the "Why?" button.
 */
import { query, toISO } from "../db";
import type { ProvenanceEntry, ScoredMemory } from "./types";

export function entriesFromMemories(memories: ScoredMemory[]): ProvenanceEntry[] {
  return memories.map((m) => ({
    id: m.id,
    layer: "semantic" as const,
    confidence: m.confidenceNow,
    score: m.score,
    statement: m.statement,
  }));
}

/** Persist the provenance of one agent output. Returns the provenance row id. */
export async function recordProvenance(
  vertical: string,
  sessionId: string,
  outputText: string,
  contributing: ProvenanceEntry[],
): Promise<string> {
  const res = await query<{ id: string }>(
    `INSERT INTO provenance (vertical, session_id, output_text, contributing_memories)
     VALUES ($1,$2,$3,$4) RETURNING id`,
    [vertical, sessionId, outputText, JSON.stringify(contributing)],
  );
  return res.rows[0].id;
}

export interface ProvenanceRecord {
  id: string;
  vertical: string;
  sessionId: string;
  outputText: string;
  contributing: ProvenanceEntry[];
  createdAt: string;
}

interface RawProvenance {
  id: string;
  vertical: string;
  session_id: string;
  output_text: string;
  contributing_memories: ProvenanceEntry[];
  created_at: string;
}

function map(r: RawProvenance): ProvenanceRecord {
  return {
    id: r.id,
    vertical: r.vertical,
    sessionId: r.session_id,
    outputText: r.output_text,
    contributing: r.contributing_memories ?? [],
    createdAt: toISO(r.created_at),
  };
}

export async function getProvenance(id: string): Promise<ProvenanceRecord | null> {
  const res = await query<RawProvenance>(`SELECT * FROM provenance WHERE id=$1`, [id]);
  return res.rows[0] ? map(res.rows[0]) : null;
}

export async function getSessionProvenance(
  vertical: string,
  sessionId: string,
): Promise<ProvenanceRecord[]> {
  const res = await query<RawProvenance>(
    `SELECT * FROM provenance WHERE vertical=$1 AND session_id=$2 ORDER BY created_at DESC`,
    [vertical, sessionId],
  );
  return res.rows.map(map);
}
