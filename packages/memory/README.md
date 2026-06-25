# @praxis/memory

Domain-agnostic long-term memory substrate for AI agents. One engine, many
verticals.

> This is the SDK skeleton. The substrate is implemented in the Praxis app under
> `lib/memory` and re-exported here so you can see it's a reusable library, not
> an app feature.

## Why

RAG plateaus: it retrieves, but it doesn't *learn*. Praxis adds the missing
layers an agent needs to get measurably better over sessions.

## The four layers

| Layer | What | Lifecycle |
|---|---|---|
| **Episodic** | Raw interaction logs | Immutable, timestamped |
| **Semantic** | Extracted facts/preferences | Ebbinghaus decay `confidence·e^(−Δt/τ)`, τ per category |
| **Procedural** | "How to help this user" patterns | Reinforced on success, weakened on failure |
| **Reflective** | Which retrievals helped | Boosts salience of useful memories |

Plus: contradiction reconciler (cosine + LLM judge, newer-wins-by-default,
never silently), forgetting daemon (archive ≠ delete), hybrid token-budget
retrieval, and provenance on every output.

## Usage

```ts
import { respond, learn, semantic, retrieval } from "@praxis/memory";

// memory-aware response (logs the turn, retrieves, injects, records provenance)
const { answer, memoriesUsed, provenanceId } = await respond(
  "career",            // vertical
  sessionId,
  "Should I take this remote fintech offer?",
);

// consolidate a session into long-term memory
await learn("career", sessionId);

// inspect / query
const active = await semantic.getActive("career");
const hits = await retrieval.retrieve("career", "comp expectations?");
```

## Verticals

The substrate knows nothing about jobs, doctors, or PRs. A **vertical** is a
config that plugs in domain categories, decay profiles, prompts, and optional
multimodal/seed adapters. Adding one is a config file — no engine changes.

## Requirements

- Postgres + pgvector
- An LLM + embeddings provider (the reference impl uses Qwen Cloud)
