import { scaffold } from "./_scaffold";

/** Aging Scaffold — scaffolded (config-only, enabled: false). */
export const aging_scaffold = scaffold({
  id: "aging-scaffold",
  displayName: "Aging Scaffold",
  icon: "life-buoy",
  description: "Daily scaffolding for early cognitive decline.",
  categories: [
    ["routines", "Daily routines and reminders"],
    ["people", "Important people and relationships"],
    ["safety", "Safety-critical facts"],
    ["orientation", "Orientation cues (date, place)"],
  ],
  systemPrompt: "You provide gentle daily scaffolding for someone with early cognitive decline, foregrounding routines, people and safety.",
});

export default aging_scaffold;
