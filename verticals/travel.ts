import { scaffold } from "./_scaffold";

/** Travel — scaffolded (config-only, enabled: false). */
export const travel = scaffold({
  id: "travel",
  displayName: "Travel",
  icon: "plane",
  description: "Preferences across hotels/airlines/neighborhoods.",
  categories: [
    ["airlines", "Airline and seat preferences"],
    ["hotels", "Hotel and lodging preferences"],
    ["neighborhoods", "Preferred neighborhoods and areas"],
    ["constraints", "Dietary, mobility and budget constraints"],
  ],
  systemPrompt: "You are a travel concierge that remembers the user's preferences across airlines, hotels and neighborhoods.",
});

export default travel;
