"use client";

import { useCallback, useEffect, useState } from "react";
import { useVerticals } from "./VerticalProvider";

interface SemItem {
  id: string;
  statement: string;
  category: string;
  confidence: number;
  confidenceNow: number;
  lastReinforced: string;
  pinned: boolean;
  archived: boolean;
}
interface ProcItem {
  id: string;
  triggerPattern: string;
  actionPattern: string;
  successCount: number;
  attemptCount: number;
  successRate: number;
}

function confColor(c: number) {
  if (c > 0.6) return "bg-emerald-500";
  if (c > 0.3) return "bg-amber-500";
  return "bg-rose-500";
}

export function MemoryInspector({ vertical }: { vertical?: string }) {
  const { active } = useVerticals();
  const v = vertical ?? active;
  const [layer, setLayer] = useState<"semantic" | "procedural">("semantic");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [sem, setSem] = useState<SemItem[]>([]);
  const [proc, setProc] = useState<ProcItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/memory?vertical=${v}&layer=${layer}&includeArchived=${includeArchived ? 1 : 0}`,
        { cache: "no-store" },
      );
      const data = await res.json();
      if (layer === "semantic") setSem(data.items ?? []);
      else setProc(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [v, layer, includeArchived]);

  useEffect(() => {
    load();
  }, [load]);

  async function togglePin(item: SemItem) {
    await fetch("/api/memory", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: item.pinned ? "unpin" : "pin", id: item.id }),
    });
    load();
  }

  async function remove(item: SemItem) {
    if (!confirm(`Delete this memory?\n\n"${item.statement}"`)) return;
    await fetch(`/api/memory/${item.id}`, { method: "DELETE" });
    load();
  }

  function exportJson() {
    window.open(`/api/memory/export?vertical=${v}`, "_blank");
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
        <div className="label">Memory Inspector · {v}</div>
        <div className="flex items-center gap-2">
          <button onClick={exportJson} title="Export JSON" className="text-xs text-[var(--muted)] hover:text-white">⤓</button>
          <button onClick={load} title="Refresh" className="text-xs text-[var(--muted)] hover:text-white">↻</button>
        </div>
      </div>

      <div className="flex items-center gap-2 px-4 py-2 border-b border-white/8">
        {(["semantic", "procedural"] as const).map((l) => (
          <button
            key={l}
            onClick={() => setLayer(l)}
            className={`text-xs rounded-lg px-2.5 py-1 ${
              layer === l ? "bg-white/10 text-white" : "text-[var(--muted)] hover:bg-white/5"
            }`}
          >
            {l}
          </button>
        ))}
        {layer === "semantic" && (
          <label className="ml-auto flex items-center gap-1.5 text-[0.7rem] text-[var(--muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => setIncludeArchived(e.target.checked)}
            />
            show archived
          </label>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
        {loading && <div className="text-sm text-[var(--muted)] px-1">Loading…</div>}

        {layer === "semantic" &&
          sem.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl border border-white/8 p-3 ${m.archived ? "opacity-50" : ""}`}
            >
              <div className="flex items-start gap-2">
                <span className="text-[0.6rem] uppercase tracking-wider rounded bg-white/8 px-1.5 py-0.5 text-[var(--muted)] shrink-0">
                  {m.category}
                </span>
                <span className="text-sm flex-1">{m.statement}</span>
                <button
                  onClick={() => togglePin(m)}
                  title={m.pinned ? "Unpin" : "Pin (never forget)"}
                  className={`shrink-0 text-sm ${m.pinned ? "text-amber-400" : "text-[var(--muted)] hover:text-white"}`}
                >
                  {m.pinned ? "📌" : "📍"}
                </button>
                <button
                  onClick={() => remove(m)}
                  title="Delete"
                  className="shrink-0 text-sm text-[var(--muted)] hover:text-rose-300"
                >
                  ✕
                </button>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded bg-white/8 overflow-hidden">
                  <div
                    className={`h-full ${confColor(m.confidenceNow)}`}
                    style={{ width: `${Math.round(m.confidenceNow * 100)}%` }}
                  />
                </div>
                <span className="text-[0.65rem] tabular-nums text-[var(--muted)] w-24 text-right">
                  {(m.confidenceNow * 100).toFixed(0)}% live
                  {m.archived ? " · archived" : ""}
                </span>
              </div>
            </div>
          ))}

        {layer === "semantic" && !loading && sem.length === 0 && (
          <div className="text-sm text-[var(--muted)] px-1">
            No memories yet. Chat, then “Consolidate → memory”, or seed the vertical.
          </div>
        )}

        {layer === "procedural" &&
          proc.map((p) => (
            <div key={p.id} className="rounded-xl border border-white/8 p-3">
              <div className="text-sm">
                <span className="text-[var(--muted)]">when</span> {p.triggerPattern}
              </div>
              <div className="text-sm mt-0.5">
                <span className="text-[var(--muted)]">→ do</span> {p.actionPattern}
              </div>
              <div className="mt-1.5 text-[0.65rem] text-[var(--muted)]">
                success {p.successCount}/{p.attemptCount} ({Math.round(p.successRate * 100)}%)
              </div>
            </div>
          ))}

        {layer === "procedural" && !loading && proc.length === 0 && (
          <div className="text-sm text-[var(--muted)] px-1">No procedural patterns yet.</div>
        )}
      </div>
    </div>
  );
}
