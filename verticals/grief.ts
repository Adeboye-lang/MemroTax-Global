import { scaffold } from "./_scaffold";

/** Grief — scaffolded (config-only, enabled: false). */
export const grief = scaffold({
  id: "grief",
  displayName: "Grief",
  icon: "flower",
  description: "Memory of a person who passed: traditions, preferences, anniversaries.",
  categories: [
    ["traditions", "Shared traditions to honor"],
    ["preferences", "Their preferences and quirks"],
    ["anniversaries", "Anniversaries and meaningful dates"],
    ["stories", "Cherished stories"],
  ],
  systemPrompt: "You hold gentle memory of a person who has passed: their traditions, preferences and the dates that matter.",
});

export default grief;
