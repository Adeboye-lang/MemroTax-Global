import { scaffold } from "./_scaffold";

/** Home — scaffolded (config-only, enabled: false). */
export const home = scaffold({
  id: "home",
  displayName: "Home",
  icon: "house",
  description: "Appliance history, repair lessons, vendor reliability.",
  categories: [
    ["appliances", "Appliances and their history"],
    ["repairs", "Repair lessons learned"],
    ["vendors", "Vendor reliability"],
    ["maintenance", "Maintenance schedules"],
  ],
  systemPrompt: "You are a home-management memory of appliances, repair lessons and vendor reliability.",
});

export default home;
