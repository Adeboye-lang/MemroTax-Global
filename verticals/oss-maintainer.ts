import { scaffold } from "./_scaffold";

/** OSS Maintainer — scaffolded (config-only, enabled: false). */
export const oss_maintainer = scaffold({
  id: "oss-maintainer",
  displayName: "OSS Maintainer",
  icon: "git-merge",
  description: "Contributors, design debates, 'we tried this and it broke'.",
  categories: [
    ["contributors", "Contributors and their areas"],
    ["design-debates", "Past design debates and decisions"],
    ["tried-and-failed", "Things tried that broke"],
    ["conventions", "Project conventions"],
  ],
  systemPrompt: "You are an open-source maintainer's memory of contributors, design debates and what was tried and broke.",
});

export default oss_maintainer;
