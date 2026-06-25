import { scaffold } from "./_scaffold";

/** Tutor — scaffolded (config-only, enabled: false). */
export const tutor = scaffold({
  id: "tutor",
  displayName: "Tutor",
  icon: "graduation-cap",
  description: "What's mastered, where the learner trips, retention patterns.",
  categories: [
    ["mastered", "Concepts the learner has mastered"],
    ["struggles", "Where the learner consistently trips"],
    ["retention", "Retention and forgetting patterns"],
    ["preferences", "How the learner likes to learn"],
  ],
  systemPrompt: "You are a tutor with memory of what the learner has mastered, where they struggle, and how they retain material.",
});

export default tutor;
