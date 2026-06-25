import { scaffold } from "./_scaffold";

/** Lawyer — scaffolded (config-only, enabled: false). */
export const lawyer = scaffold({
  id: "lawyer",
  displayName: "Lawyer",
  icon: "scale",
  description: "Cases, precedents, judge tendencies, opposing counsel patterns.",
  categories: [
    ["cases", "Active and past cases"],
    ["precedents", "Useful precedents and citations"],
    ["judges", "Judge tendencies"],
    ["opposing-counsel", "Opposing counsel patterns"],
  ],
  systemPrompt: "You are a legal practice brain remembering cases, precedents, judge tendencies and opposing counsel patterns.",
});

export default lawyer;
