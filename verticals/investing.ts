import { scaffold } from "./_scaffold";

/** Investing — scaffolded (config-only, enabled: false). */
export const investing = scaffold({
  id: "investing",
  displayName: "Investing",
  icon: "trending-up",
  description: "Trade journal: theses, lessons from past mistakes.",
  categories: [
    ["theses", "Investment theses and their rationale"],
    ["positions", "Current and past positions"],
    ["lessons", "Lessons from wins and losses"],
    ["risk-rules", "Personal risk rules and limits"],
  ],
  systemPrompt: "You are an investing journal companion that remembers the user's theses, positions and the lessons from their mistakes.",
});

export default investing;
