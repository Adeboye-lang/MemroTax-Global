/**
 * The Vertical interface — the platform contract.
 *
 * Adding a new vertical = writing one config file that exports a `Vertical`.
 * The substrate (/lib/memory) never imports verticals directly; it only reads
 * this config via the registry. That's what keeps the engine domain-agnostic.
 */

export interface SemanticCategory {
  /** stable id, e.g. 'role-preferences' */
  id: string;
  label: string;
  description: string;
}

export interface DecayProfile {
  /** category id this profile applies to */
  category: string;
  /** τ in days for confidence_now = confidence * exp(-Δt_days / τ). Larger = slower forgetting. */
  tauDays: number;
}

export interface OutcomeSignal {
  /** stable id, e.g. 'offer', 'rejection' */
  id: string;
  label: string;
  /** does hitting this signal count as success for procedural reinforcement? */
  success: boolean;
}

export interface DashboardWidget {
  id: string;
  title: string;
  /** widget kind the UI knows how to render */
  kind: "stat" | "list" | "chart";
}

export interface ExtractedFields {
  [key: string]: unknown;
}

// Lightweight episode shape passed to optional adapters (avoids importing
// the memory layer into vertical configs).
export interface EpisodeLite {
  id: string;
  type: string;
  content: string;
  outcome?: string | null;
  createdAt: string;
}

export interface Vertical {
  id: string;
  displayName: string;
  icon: string;
  description: string;
  /** Flagship verticals are enabled; scaffolded ones ship as config-only. */
  enabled: boolean;

  // Memory configuration
  semanticCategories: SemanticCategory[];
  decayProfiles: DecayProfile[];
  outcomeSignals: OutcomeSignal[];

  // Prompts
  systemPrompt: string;
  extractionPrompt: string;
  proceduralPrompt: string;

  // Optional adapters
  multimodalAdapter?: (imageUrl: string) => Promise<ExtractedFields>;
  outcomeDetector?: (episodes: EpisodeLite[]) => OutcomeSignal[];
  seedData?: () => Promise<
    Array<{ type: string; content: string; outcome?: string | null }>
  >;

  // UI
  dashboardWidgets?: DashboardWidget[];
}

/** Default τ used when a category has no explicit DecayProfile. */
export const DEFAULT_TAU_DAYS = 120;
