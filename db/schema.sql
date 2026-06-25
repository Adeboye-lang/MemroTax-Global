-- Praxis memory substrate schema
-- Domain-agnostic: every row is tagged with `vertical`. The substrate knows
-- nothing about careers, doctors, or PRs — verticals plug in via config.
--
-- Embeddings use Qwen `text-embedding-v3` at 1024 dimensions.

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- gen_random_uuid()

-- --------------------------------------------------------------------------
-- Layer 1: Episodic memory — raw, timestamped, immutable interaction logs.
-- Source-of-truth for the derived layers.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS episodic_memory (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vertical     TEXT        NOT NULL,
  session_id   TEXT        NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  type         TEXT        NOT NULL,            -- user_message | agent_output | event | outcome
  content      TEXT        NOT NULL,
  outcome      TEXT,                            -- nullable success/failure signal
  embedding    VECTOR(1024),
  metadata     JSONB       NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_episodic_vertical    ON episodic_memory (vertical);
CREATE INDEX IF NOT EXISTS idx_episodic_session     ON episodic_memory (vertical, session_id);
CREATE INDEX IF NOT EXISTS idx_episodic_created     ON episodic_memory (vertical, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_episodic_embedding   ON episodic_memory
  USING hnsw (embedding vector_cosine_ops);

-- --------------------------------------------------------------------------
-- Layer 2: Semantic memory — extracted facts/preferences with decay.
-- confidence_now = confidence * exp(-Δt / τ); τ is vertical/category config.
-- We store the reinforced `confidence` at `last_reinforced`; decay.ts computes
-- the live value. Archived rows (below threshold) are kept for the Time Machine.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS semantic_memory (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vertical           TEXT        NOT NULL,
  statement          TEXT        NOT NULL,
  category           TEXT        NOT NULL,
  confidence         DOUBLE PRECISION NOT NULL DEFAULT 1.0,  -- value at last_reinforced
  confidence_initial DOUBLE PRECISION NOT NULL DEFAULT 1.0,
  last_reinforced    TIMESTAMPTZ NOT NULL DEFAULT now(),
  source_episode_ids UUID[]      NOT NULL DEFAULT '{}',
  superseded_by      UUID        REFERENCES semantic_memory(id) ON DELETE SET NULL,
  pinned             BOOLEAN     NOT NULL DEFAULT false,   -- never-forget flag
  archived           BOOLEAN     NOT NULL DEFAULT false,   -- forgotten (not deleted)
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  embedding          VECTOR(1024),
  metadata           JSONB       NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_semantic_vertical   ON semantic_memory (vertical);
CREATE INDEX IF NOT EXISTS idx_semantic_category   ON semantic_memory (vertical, category);
CREATE INDEX IF NOT EXISTS idx_semantic_active     ON semantic_memory (vertical, archived, superseded_by);
CREATE INDEX IF NOT EXISTS idx_semantic_embedding  ON semantic_memory
  USING hnsw (embedding vector_cosine_ops);

-- --------------------------------------------------------------------------
-- Layer 3: Procedural memory — learned "how to do X for this user" patterns.
-- Reinforced on success, weakened on failure (success_count / attempt_count).
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS procedural_memory (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vertical        TEXT        NOT NULL,
  trigger_pattern TEXT        NOT NULL,
  action_pattern  TEXT        NOT NULL,
  success_count   INTEGER     NOT NULL DEFAULT 0,
  attempt_count   INTEGER     NOT NULL DEFAULT 0,
  last_used       TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  embedding       VECTOR(1024),
  metadata        JSONB       NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_procedural_vertical  ON procedural_memory (vertical);
CREATE INDEX IF NOT EXISTS idx_procedural_embedding ON procedural_memory
  USING hnsw (embedding vector_cosine_ops);

-- --------------------------------------------------------------------------
-- Layer 4: Reflective memory — meta-memory on which retrievals helped.
-- Boosts salience of frequently-useful memories.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reflective_memory (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id       UUID        NOT NULL,
  memory_layer    TEXT        NOT NULL,         -- episodic | semantic | procedural
  vertical        TEXT        NOT NULL,
  retrieval_count INTEGER     NOT NULL DEFAULT 0,
  helpful_count   INTEGER     NOT NULL DEFAULT 0,
  last_retrieved  TIMESTAMPTZ,
  UNIQUE (memory_id, memory_layer)
);

CREATE INDEX IF NOT EXISTS idx_reflective_memory ON reflective_memory (memory_id, memory_layer);

-- --------------------------------------------------------------------------
-- Provenance — every agent output records the memories that contributed.
-- Powers the "Why?" button.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS provenance (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vertical                TEXT        NOT NULL,
  session_id              TEXT        NOT NULL,
  output_text             TEXT        NOT NULL,
  contributing_memories   JSONB       NOT NULL DEFAULT '[]'::jsonb, -- [{id, layer, confidence, score}]
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_provenance_session ON provenance (vertical, session_id);

-- --------------------------------------------------------------------------
-- Contradiction inbox — unresolved conflicts surfaced to the user.
-- Newer wins by default but never silently; resolution recorded here.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contradictions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vertical     TEXT        NOT NULL,
  memory_id_a  UUID        NOT NULL,            -- existing memory
  memory_id_b  UUID        NOT NULL,            -- newer memory
  similarity   DOUBLE PRECISION,
  judge_reason TEXT,
  status       TEXT        NOT NULL DEFAULT 'unresolved', -- unresolved | resolved
  resolution   TEXT,                            -- newer_wins | older_wins | both_kept | merged
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_contradictions_open ON contradictions (vertical, status);
