import { scaffold } from "./_scaffold";

/** Founder — scaffolded (config-only, enabled: false). */
export const founder = scaffold({
  id: "founder",
  displayName: "Founder",
  icon: "rocket",
  description: "Investor/customer/mentor brain: intros, follow-ups, what each cares about.",
  categories: [
    ["investors", "Investors, their theses and stage focus"],
    ["customers", "Customers, needs and objections"],
    ["mentors", "Mentors and their advice"],
    ["follow-ups", "Outstanding follow-ups and intros"],
  ],
  systemPrompt: "You are a founder's second brain across investors, customers and mentors, remembering what each cares about and what is owed.",
});

export default founder;
