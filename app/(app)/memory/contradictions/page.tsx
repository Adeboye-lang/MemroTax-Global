"use client";

import { ContradictionInbox } from "../../../components/ContradictionInbox";

export default function ContradictionsPage() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Contradiction Inbox</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          When a new belief conflicts with an old one, the newer wins by default — but never
          silently. Resolve conflicts here; older beliefs are kept (archived), never deleted.
        </p>
      </div>
      <ContradictionInbox />
    </div>
  );
}
