import { scaffold } from "./_scaffold";

/** Relationships — scaffolded (config-only, enabled: false). */
export const relationships = scaffold({
  id: "relationships",
  displayName: "Relationships",
  icon: "users",
  description: "Personal CRM: who you know, last contact, commitments owed.",
  categories: [
    ["contacts", "People in your circle and how you know them"],
    ["last-contact", "When you last spoke and about what"],
    ["commitments", "Promises and favors owed in either direction"],
    ["preferences", "What each person cares about"],
  ],
  systemPrompt: "You are a personal relationship manager with memory of the user's people: who they are, last contact, and commitments owed.",
});

export default relationships;
