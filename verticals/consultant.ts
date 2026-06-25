import { scaffold } from "./_scaffold";

/** Consultant — scaffolded (config-only, enabled: false). */
export const consultant = scaffold({
  id: "consultant",
  displayName: "Consultant",
  icon: "briefcase-business",
  description: "Client engagements, frameworks that landed, recurring patterns.",
  categories: [
    ["clients", "Client engagements and context"],
    ["frameworks", "Frameworks that landed well"],
    ["patterns", "Recurring client patterns"],
    ["deliverables", "Deliverable preferences"],
  ],
  systemPrompt: "You are a consulting brain remembering client engagements, frameworks that worked, and recurring patterns.",
});

export default consultant;
