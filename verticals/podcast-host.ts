import { scaffold } from "./_scaffold";

/** Podcast Host — scaffolded (config-only, enabled: false). */
export const podcast_host = scaffold({
  id: "podcast-host",
  displayName: "Podcast Host",
  icon: "mic",
  description: "Guests, prep docs, what landed, follow-ups.",
  categories: [
    ["guests", "Guests and their expertise"],
    ["prep", "Prep notes and angles"],
    ["what-landed", "Segments and questions that landed"],
    ["follow-ups", "Post-show follow-ups"],
  ],
  systemPrompt: "You are a podcast host's memory of guests, prep, what landed and follow-ups.",
});

export default podcast_host;
