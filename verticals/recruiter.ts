import { scaffold } from "./_scaffold";

/** Recruiter — scaffolded (config-only, enabled: false). */
export const recruiter = scaffold({
  id: "recruiter",
  displayName: "Recruiter",
  icon: "user-search",
  description: "Candidates, hiring-manager preferences, placement outcomes.",
  categories: [
    ["candidates", "Candidates and their strengths"],
    ["hiring-managers", "Hiring manager preferences"],
    ["roles", "Open roles and requirements"],
    ["outcomes", "Placement outcomes and feedback"],
  ],
  systemPrompt: "You are a recruiting brain remembering candidates, hiring-manager preferences and placement outcomes.",
});

export default recruiter;
