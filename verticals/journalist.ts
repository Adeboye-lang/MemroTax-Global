import { scaffold } from "./_scaffold";

/** Journalist — scaffolded (config-only, enabled: false). */
export const journalist = scaffold({
  id: "journalist",
  displayName: "Journalist",
  icon: "newspaper",
  description: "Sources, tips, off-record context, story threads.",
  categories: [
    ["sources", "Sources and their reliability"],
    ["tips", "Tips and leads"],
    ["off-record", "Off-record context to protect"],
    ["threads", "Ongoing story threads"],
  ],
  systemPrompt: "You are a journalist's memory of sources, tips, off-record context and story threads.",
});

export default journalist;
