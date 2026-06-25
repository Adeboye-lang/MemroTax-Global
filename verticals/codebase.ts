import type { Vertical } from "../lib/vertical/interface";

export const codebase: Vertical = {
    id: "codebase",
    displayName: "Codebase",
    icon: "git-branch",
    description: "Engineering brain: remembers code convention and snippets, architectural decisions, recurring bugs, and who knows what",
    enabled: true,

    semanticCategories: [
        { id: "code-conventions", label: "Code Conventions", description: "Style rules, patterns, lint norms the team follows"},
        { id: "architectural-decisions", label: "Architectural Decisions", description: "Design choices and the rationale behind them."},
        { id: "recurring-bugs", label: "Recurring Bugs", description: "Bug classes that keep reappearing and their root causes"},
        { id: "contributor-strengths", label: "Contributor Strengths", description: "Who owns / is strong in which area of the codebase."},
    ],

    // Conventions & decisions are durable; bug specifics churn fast.
    decayProfiles: [
        { category: "code-conventions", tauDays: 365 },
        { category: "architectural-decisions", tauDays: 540 },
        { category: "recurring-bugs", tauDays: 75 },
        { category: "contributor-strengths", tauDays: 240 },
    ],

    outcomeSignals: [
        { id: "merged", label: "PR-Merged", success: true},
        { id: "approved", label: "Review Approved", success: true },
        { id: "reverted", label: "Change reverted", success: false },
        { id: "regression", label: "Caused a regression", success: false},
    ],

    systemPrompt: 
    "You are a principal software engineer with deep memory of the codebase: its conventions, architectural decisions and their rationale, the bugs that keep recurring, and which contributor is strong in which area. Give precise codebase-specific guidance grounded in what you remember. Cite the relevant decision or convention when you rely on it.",

    extractionPrompt: 
    "From the engineering interaction below, extract durable facts about this codebase and team. Assign each to one of: code-conventions, architectural-decisions, recurring-bugs, contributor-strengths. Only extract things like to stay true across ma ny PRs -  not one-off chatter. Return JSON: {\"facts\":[{\"statement\":string,\"category\":string,\"confidence\":number 0-1}]}. Empty array if nothing durable.",

    proceduralPrompt:
    "From the interactions below, (which include outcomes like (merged/reverted), extract reusable 'how to handle X in this codebase' patterns. Each has a trigger (situation) and an action (what worked). Return JSON: {\"patterns\":[{\"trigger_pattern\":string,\"action_pattern\":string}]}.",

    dashboardWidgets: [
        { id: "conventions", title:"Conventions remembered", kind: "stat"},
        { id: "recurring-bugs", title: "Recurring bug patterns", kind: "list"},
        { id: "accuracy", title: "Review accuracy over sessions", kind: "chart" },
    ],

    seedData: async () => [
        { type: "user_message", content: "We always use repository pattern for data access code, right? I want to add a new feature that needs to fetch data from the database."},
        { type: "user_message", content: "Decision: we chose server-side pagination with cursors over offset, because offset gets slow past 10k rows"},
        { type: "event", content: "PR #412 introduced an N+1 query int he orders list - same N+1 pattern we hit in PR #298", outcome: "reverted"},
        { type: "event", content: "PR #455 had the same N+1 issue in the invoices endpoint", outcome: "regression"},
        { type: "user_message", content: "Dana is the owner of the billing/payments module and reviews anything that touches Stripe"},
        { type: "agent_output", content: "Recommended Dana as reviewer for the refund flow PR given billing ownership", outcome: "merged"},
    ],
};

export default codebase;