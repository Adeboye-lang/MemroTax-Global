import { scaffold } from "./_scaffold";

/** Diaspora — scaffolded (config-only, enabled: false). */
export const diaspora = scaffold({
  id: "diaspora",
  displayName: "Diaspora",
  icon: "globe",
  description: "Visa journeys, remittance patterns, multi-country family obligations.",
  categories: [
    ["visa", "Visa and immigration status"],
    ["remittance", "Remittance patterns and obligations"],
    ["family", "Multi-country family obligations"],
    ["documents", "Key documents and deadlines"],
  ],
  systemPrompt: "You are a diaspora life companion remembering visa journeys, remittances and multi-country family obligations.",
});

export default diaspora;
