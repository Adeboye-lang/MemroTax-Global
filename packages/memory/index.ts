/**
 * @praxis/memory — public entrypoint (skeleton).
 *
 * The substrate's real implementation lives in the app at `lib/memory`. This
 * package re-exports it so the engine is consumable as a standalone library:
 *
 *   import { respond, learn, semantic, retrieval } from "@praxis/memory";
 *
 * Publishing for real would copy `lib/memory`, `lib/qwen`, `lib/vertical` into
 * `./src` and point `main`/`types` there. The shape below is the stable API.
 */
export * from "../../lib/memory";

export const PRAXIS_MEMORY_VERSION = "0.1.0";

/**
 * The four memory layers the substrate models:
 *  - episodic:   raw, immutable, timestamped interaction logs
 *  - semantic:   extracted facts/preferences with Ebbinghaus decay
 *  - procedural: learned "how to help this user" patterns w/ success tracking
 *  - reflective: meta-memory on which retrievals helped (salience)
 */
export const MEMORY_LAYERS = [
  "episodic",
  "semantic",
  "procedural",
  "reflective",
] as const;
