import { scaffold } from "./_scaffold";

/** Caregiver — scaffolded (config-only, enabled: false). */
export const caregiver = scaffold({
  id: "caregiver",
  displayName: "Caregiver",
  icon: "heart-handshake",
  description: "Caring for an aging/ill family member: meds, appointments, behavioral patterns.",
  categories: [
    ["medications", "The care recipient's medications and schedule"],
    ["appointments", "Appointments and providers"],
    ["behaviors", "Behavioral patterns and triggers"],
    ["preferences", "Comfort routines and preferences"],
  ],
  systemPrompt: "You support someone caring for an aging or ill family member, remembering meds, appointments and behavioral patterns.",
});

export default caregiver;
