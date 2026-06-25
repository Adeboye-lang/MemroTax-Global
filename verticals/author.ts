import { scaffold } from "./_scaffold";

/** Author — scaffolded (config-only, enabled: false). */
export const author = scaffold({
  id: "author",
  displayName: "Author",
  icon: "book-open",
  description: "Character bibles, plot threads, recurring themes.",
  categories: [
    ["characters", "Character bibles and arcs"],
    ["plot-threads", "Open plot threads"],
    ["themes", "Recurring themes and motifs"],
    ["world", "Worldbuilding facts"],
  ],
  systemPrompt: "You are an author's memory of character bibles, plot threads and recurring themes.",
});

export default author;
