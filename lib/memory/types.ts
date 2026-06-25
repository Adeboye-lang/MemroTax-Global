/** Shared types for the Praxis memory substrate. */

export type MemoryLayer = "episodic" | "semantic" | "procedural";

export interface Episode {
  id: string;
  vertical: string;
  sessionId: string;
  createdAt: string;
  type: string;
  content: string;
  outcome: string | null;
  metadata: Record<string, unknown>;
}

export interface SemanticMemory {
  id: string;
  vertical: string;
  statement: string;
  category: string;
  /** stored confidence at last_reinforced (not decayed) */
  confidence: number;
  confidenceInitial: number;
  lastReinforced: string;
  sourceEpisodeIds: string[];
  supersededBy: string | null;
  pinned: boolean;
  archived: boolean;
  createdAt: string;
  metadata: Record<string, unknown>;
}

/** A semantic memory with its live (decayed) confidence + salience computed. */
export interface ScoredMemory extends SemanticMemory {
  confidenceNow: number;
  similarity: number;
  salience: number;
  score: number;
}

export interface ProceduralMemory {
  id: string;
  vertical: string;
  triggerPattern: string;
  actionPattern: string;
  successCount: number;
  attemptCount: number;
  successRate: number;
  lastUsed: string | null;
}

export interface Contradiction {
  id: string;
  vertical: string;
  memoryIdA: string;
  memoryIdB: string;
  similarity: number | null;
  judgeReason: string | null;
  status: "unresolved" | "resolved";
  resolution: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface ProvenanceEntry {
  id: string;
  layer: MemoryLayer;
  confidence: number;
  score: number;
  statement?: string;
}
