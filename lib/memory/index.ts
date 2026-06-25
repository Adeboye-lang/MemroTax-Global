/**
 * @praxis/memory — public API of the Praxis memory substrate.
 *
 * This module is the contract the SDK (/packages/memory) re-exports. Everything
 * here is vertical-agnostic: callers pass a `vertical` id and the substrate does
 * the rest (retrieval, decay, reconciliation, provenance).
 */
import { chat } from "../qwen/client";
import { getVertical } from "../vertical/registry";
import { getSessionEpisodes, logEpisode } from "./episodic";
import { extractPatterns, learnPattern } from "./procedural";
import { entriesFromMemories, recordProvenance } from "./provenance";
import { retrieve, toContextBlock } from "./retrieval";
import { remember } from "./semantic";
import type { ProvenanceEntry, ScoredMemory } from "./types";

// ---- Re-exports: the substrate's public surface -------------------------- //
export * as episodic from "./episodic";
export * as semantic from "./semantic";
export * as procedural from "./procedural";
export * as reflective from "./reflective";
export * as reconciler from "./reconciler";
export * as provenance from "./provenance";
export * as retrieval from "./retrieval";
export * as decay from "./decay";
export type * from "./types";

export interface RespondResult {
  answer: string;
  memoriesUsed: ScoredMemory[];
  provenance: ProvenanceEntry[];
  provenanceId: string | null;
}

/**
 * Memory-aware response. Logs the user turn, retrieves relevant memories,
 * injects them into the vertical's system prompt, calls Qwen, logs the agent
 * turn, and records provenance for the "Why?" button.
 */
export async function respond(
  verticalId: string,
  sessionId: string,
  userMessage: string,
  opts: { tokenBudget?: number; asOf?: Date } = {},
): Promise<RespondResult> {
  const v = getVertical(verticalId);

  await logEpisode({
    vertical: verticalId,
    sessionId,
    type: "user_message",
    content: userMessage,
  });

  const memories = await retrieve(verticalId, userMessage, {
    tokenBudget: opts.tokenBudget,
    asOf: opts.asOf,
  });

  const systemPrompt = `${v.systemPrompt}

What you remember about this user:
${toContextBlock(memories)}

Use these memories to personalize your answer. If a memory is directly relevant, rely on it.`;

  const answer = await chat([
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage },
  ]);

  await logEpisode({
    vertical: verticalId,
    sessionId,
    type: "agent_output",
    content: answer,
  });

  const provEntries = entriesFromMemories(memories);
  const provenanceId = await recordProvenance(
    verticalId,
    sessionId,
    answer,
    provEntries,
  );

  return { answer, memoriesUsed: memories, provenance: provEntries, provenanceId };
}

/**
 * Memory-OFF baseline (for the on/off toggle): same prompt, no retrieval.
 * Intentionally does not log or learn — it's a control.
 */
export async function respondWithoutMemory(
  verticalId: string,
  userMessage: string,
): Promise<string> {
  const v = getVertical(verticalId);
  return chat([
    { role: "system", content: v.systemPrompt },
    { role: "user", content: userMessage },
  ]);
}

/**
 * Consolidate a session into long-term memory: extract semantic facts from the
 * conversation and procedural patterns from episodes that carry outcomes.
 */
export async function learn(
  verticalId: string,
  sessionId: string,
): Promise<{ semantic: Awaited<ReturnType<typeof remember>>; patterns: number }> {
  const episodes = await getSessionEpisodes(verticalId, sessionId);
  const transcript = episodes
    .map((e) => `[${e.type}${e.outcome ? `:${e.outcome}` : ""}] ${e.content}`)
    .join("\n");
  const episodeIds = episodes.map((e) => e.id);

  const semantic = await remember(verticalId, transcript, episodeIds);

  // Procedural learning only from episodes with outcomes.
  let patterns = 0;
  const withOutcomes = episodes.filter((e) => e.outcome);
  if (withOutcomes.length > 0) {
    const outcomeText = withOutcomes
      .map((e) => `[outcome:${e.outcome}] ${e.content}`)
      .join("\n");
    const extracted = await extractPatterns(verticalId, outcomeText);
    for (const p of extracted) {
      await learnPattern(verticalId, p.trigger_pattern, p.action_pattern);
      patterns += 1;
    }
  }

  return { semantic, patterns };
}
