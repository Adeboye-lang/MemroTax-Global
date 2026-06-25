import { scaffold } from "./_scaffold";

/** Creator — scaffolded (config-only, enabled: false). */
export const creator = scaffold({
  id: "creator",
  displayName: "Creator",
  icon: "clapperboard",
  description: "Content performance, audience patterns, parked ideas.",
  categories: [
    ["performance", "What content performed and why"],
    ["audience", "Audience patterns and preferences"],
    ["ideas", "Parked content ideas"],
    ["cadence", "Posting cadence that works"],
  ],
  systemPrompt: "You are a content creator's memory of performance, audience patterns and parked ideas.",
});

export default creator;
