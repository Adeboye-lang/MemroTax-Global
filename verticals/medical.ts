import type { Vertical } from "../lib/vertical/interface";

/**
 * Medical vertical — flagship, enabled. Heavy on the forgetting demo.
 * Resolved acute conditions decay; chronic conditions / allergies do not.
 *
 * NOTE: backdating of the acute condition (so it has already decayed at demo
 * time) happens in the seed script (demo/seed-medical.ts), which passes a past
 * `createdAt` to semantic.remember — the Vertical.seedData contract only carries
 * episode content, so the seed script is where the decay history is built.
 */
export const medical: Vertical = {
  id: "medical",
  displayName: "Medical",
  icon: "heart-pulse",
  description:
    "Personal health memory: chronic conditions, medications, allergies, test results, and what actually worked — with acute issues forgotten over time.",
  enabled: true,

  semanticCategories: [
    { id: "chronic-conditions", label: "Chronic Conditions", description: "Ongoing diagnoses that persist (asthma, hypertension, etc.)." },
    { id: "medications", label: "Medications", description: "Current and past meds, doses, and responses." },
    { id: "allergies", label: "Allergies", description: "Drug/food/environmental allergies — safety-critical." },
    { id: "test-results", label: "Test Results", description: "Labs and measurements, which become stale over time." },
    { id: "provider-preferences", label: "Provider Preferences", description: "Preferred doctors, clinics, communication style." },
  ],

  
  decayProfiles: [
    { category: "chronic-conditions", tauDays: 3650 },
    { category: "allergies", tauDays: 7300 },
    { category: "medications", tauDays: 180 },
    { category: "test-results", tauDays: 45 },
    { category: "provider-preferences", tauDays: 365 },
  ],

  outcomeSignals: [
    { id: "improved", label: "Symptom improved", success: true },
    { id: "resolved", label: "Condition resolved", success: true },
    { id: "worsened", label: "Symptom worsened", success: false },
    { id: "side-effect", label: "Adverse side effect", success: false },
  ],

  systemPrompt:
    "You are a careful health companion with long-term memory of this person: their chronic conditions, medications, allergies, recent test results, and provider preferences. You are NOT a doctor and never diagnose or prescribe — you help them track, recall, and prepare. Always foreground safety-critical memory (allergies, interactions). Distinguish chronic facts (durable) from acute ones (which may be outdated).",

  extractionPrompt:
    "From the health interaction below, extract durable health facts about this person. Assign each to one of: chronic-conditions, medications, allergies, test-results, provider-preferences. Mark allergies and chronic conditions with high confidence. Do not extract transient feelings. Return JSON: {\"facts\":[{\"statement\":string,\"category\":string,\"confidence\":number 0-1}]}. Empty array if nothing durable.",

  proceduralPrompt:
    "From the interactions below (which include outcomes like improved/worsened), extract reusable 'what helps this person' patterns. Each has a trigger (situation/symptom) and an action (what worked). Return JSON: {\"patterns\":[{\"trigger_pattern\":string,\"action_pattern\":string}]}.",

  dashboardWidgets: [
    { id: "active-conditions", title: "Active conditions", kind: "stat" },
    { id: "medications", title: "Current medications", kind: "list" },
    { id: "accuracy", title: "Recall accuracy over sessions", kind: "chart" },
  ],

  seedData: async () => [
    // Chronic — should persist (long τ).
    { type: "user_message", content: "I have asthma, diagnosed in childhood — I use an inhaler during flare-ups." },
    { type: "user_message", content: "Severe penicillin allergy — causes hives and throat swelling. This is critical." },
    { type: "user_message", content: "I take 10mg lisinopril daily for blood pressure." },
    // Acute — the seed script backdates this so it has already decayed.
    { type: "event", content: "Sprained my left ankle playing football; swelling and pain when walking.", outcome: "resolved" },
    { type: "event", content: "CBC from last week was all within normal range.", outcome: "improved" },
    { type: "user_message", content: "I prefer Dr. Okafor at the Lekki clinic — she explains things clearly and runs on time." },
  ],
};

export default medical;
