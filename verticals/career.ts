import type { Vertical } from "../lib/vertical/interface";

/**
 * Career vertical — flagship, enabled.
 * Job applications, recruiter dossiers, CV variants, rejection patterns.
 */
export const career: Vertical = {
  id: "career",
  displayName: "Career",
  icon: "briefcase",
  description:
    "Job search brain: tracks role preferences, comp expectations, rejection patterns, and skill gaps across applications.",
  enabled: true,

  semanticCategories: [
    { id: "role-preferences", label: "Role Preferences", description: "Titles, seniority, team type, work style the user wants." },
    { id: "comp-expectations", label: "Comp Expectations", description: "Salary, equity, bonus expectations and floors." },
    { id: "location", label: "Location", description: "Geography, remote/hybrid/onsite, relocation appetite." },
    { id: "industry-fit", label: "Industry Fit", description: "Sectors and company stages the user gravitates to or avoids." },
    { id: "skill-gaps", label: "Skill Gaps", description: "Skills the user lacks or is asked about in rejections." },
  ],

  // τ in days. Stable preferences decay slowly; skill gaps churn fast.
  decayProfiles: [
    { category: "role-preferences", tauDays: 180 },
    { category: "comp-expectations", tauDays: 120 },
    { category: "location", tauDays: 365 },
    { category: "industry-fit", tauDays: 200 },
    { category: "skill-gaps", tauDays: 90 },
  ],

  outcomeSignals: [
    { id: "offer", label: "Received offer", success: true },
    { id: "advanced", label: "Advanced a stage", success: true },
    { id: "rejection", label: "Rejected", success: false },
    { id: "ghosted", label: "Ghosted", success: false },
  ],

  systemPrompt:
    "You are a sharp, candid career strategist with deep memory of this user's job search. You remember their role preferences, comp expectations, location constraints, and the patterns behind past rejections. Give specific, personalized advice grounded in what you know about them. Never give generic career platitudes when you have memory to draw on.",

  extractionPrompt:
    "From the interaction below, extract durable facts and preferences about the user's career search. Only extract things likely to stay true for weeks or months — not one-off mood. Assign each to one of these categories: role-preferences, comp-expectations, location, industry-fit, skill-gaps. Return JSON: {\"facts\":[{\"statement\":string,\"category\":string,\"confidence\":number 0-1}]}. Return an empty array if nothing durable is present.",

  proceduralPrompt:
    "From the interactions below (which include outcomes), extract reusable 'how to help this user' patterns for their job search. Each pattern has a trigger (situation) and an action (what worked or should be done). Return JSON: {\"patterns\":[{\"trigger_pattern\":string,\"action_pattern\":string}]}.",

  dashboardWidgets: [
    { id: "applications", title: "Applications tracked", kind: "stat" },
    { id: "rejection-patterns", title: "Rejection patterns", kind: "list" },
    { id: "accuracy", title: "Decision accuracy over sessions", kind: "chart" },
  ],

  seedData: async () => [
    { type: "user_message", content: "I'm looking for senior backend roles, ideally staff level eventually. I really don't want to manage people yet." },
    { type: "user_message", content: "My current base is 165k and I won't move for less than 185k plus meaningful equity." },
    { type: "user_message", content: "Remote-first only. I'm in Lagos and won't relocate." },
    { type: "agent_output", content: "Recommended applying to Series B fintech infra roles given preference for backend + fintech.", outcome: "advanced" },
    { type: "event", content: "Rejected from Acme Corp after system design round — feedback cited weak distributed systems depth.", outcome: "rejection" },
    { type: "event", content: "Rejected from Globex — same feedback, gaps in distributed systems / consensus.", outcome: "rejection" },
  ],
};

export default career;
