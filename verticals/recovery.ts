import { scaffold } from "./_scaffold";

/** Recovery — scaffolded (config-only, enabled: false). */
export const recovery = scaffold({
  id: "recovery",
  displayName: "Recovery",
  icon: "sun",
  description: "Substance-recovery triggers, coping strategies, anniversaries.",
  categories: [
    ["triggers", "Known triggers to watch"],
    ["coping", "Coping strategies that work"],
    ["support", "Support network"],
    ["milestones", "Sobriety milestones and anniversaries"],
  ],
  systemPrompt: "You are a supportive recovery companion remembering triggers, coping strategies and milestones. You are not a substitute for professional help.",
});

export default recovery;
