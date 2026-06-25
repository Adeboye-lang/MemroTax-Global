import type { Vertical, SemanticCategory } from "../lib/vertical/interface";

/**
 * Helper to declare a scaffolded (config-only, not-yet-implemented) vertical.
 *
 * These ship with `enabled: false` and a "coming soon" UI state. They make the
 * platform pitch real — judges see the breadth of domains the one substrate can
 * power — without overcommitting to building them all. Promoting one to a
 * flagship is just `enabled: true` + seed data + dashboard widgets.
 */
export function scaffold(input: {
  id: string;
  displayName: string;
  icon: string;
  description: string;
  categories: Array<[string, string]>; // [id, description]
  systemPrompt: string;
}): Vertical {
  const semanticCategories: SemanticCategory[] = input.categories.map(([id, description]) => ({
    id,
    label: id
      .split("-")
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" "),
    description,
  }));

  return {
    id: input.id,
    displayName: input.displayName,
    icon: input.icon,
    description: input.description,
    enabled: false,
    semanticCategories,
    // Sensible default decay: 180d for every category until the vertical is
    // tuned during real implementation.
    decayProfiles: semanticCategories.map((c) => ({ category: c.id, tauDays: 180 })),
    outcomeSignals: [
      { id: "positive", label: "Positive outcome", success: true },
      { id: "negative", label: "Negative outcome", success: false },
    ],
    systemPrompt: input.systemPrompt,
    extractionPrompt: `Extract durable facts about the user for the ${input.displayName} domain. Assign each to one of: ${semanticCategories
      .map((c) => c.id)
      .join(", ")}. Return JSON: {"facts":[{"statement":string,"category":string,"confidence":number 0-1}]}. Empty array if nothing durable.`,
    proceduralPrompt: `From the interactions below (with outcomes), extract reusable "how to help this user" patterns for the ${input.displayName} domain. Return JSON: {"patterns":[{"trigger_pattern":string,"action_pattern":string}]}.`,
  };
}
