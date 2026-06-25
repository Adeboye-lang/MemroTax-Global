"use client";

import { useCallback, useEffect, useState } from "react";
import { useVerticals } from "./VerticalProvider";

interface Row {
  id: string;
  vertical: string;
  memory_id_a: string;
  memory_id_b: string;
  similarity: number | null;
  judge_reason: string | null;
  created_at: string;
}

export function ContradictionInbox({ vertical }: { vertical?: string }) {
  const { active, refresh } = useVerticals();
  const v = vertical ?? active;
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/contradictions?vertical=${v}`, { cache: "no-store" });
      const data = await res.json();
      setRows(data.contradictions ?? []);
    } finally {
      setLoading(false);
    }
  }, [v]);

  useEffect(() => {
    load();
  }, [load]);

  async function resolve(id: string, resolution: string) {
    await fetch("/api/contradictions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, resolution }),
    });
    load();
    refresh();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="label">Contradiction Inbox · {v}</div>
        <button onClick={load} className="text-xs text-[var(--muted)] hover:text-white">↻</button>
      </div>

      {loading && <div className="text-sm text-[var(--muted)]">Loading…</div>}
      {!loading && rows.length === 0 && (
        <div className="panel p-6 text-sm text-[var(--muted)]">
          No unresolved conflicts. Newer beliefs are winning by default — nothing needs your call.
        </div>
      )}

      <div className="flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.id} className="panel p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[0.6rem] uppercase tracking-wider rounded bg-rose-500/20 text-rose-300 px-1.5 py-0.5">
                conflict
              </span>
              {r.similarity != null && (
                <span className="text-[0.65rem] text-[var(--muted)]">
                  similarity {(r.similarity * 100).toFixed(0)}%
                </span>
              )}
            </div>
            {r.judge_reason && (
              <div className="text-sm mb-3 text-[var(--muted)]">“{r.judge_reason}”</div>
            )}
            <div className="text-[0.7rem] text-[var(--muted)] font-mono mb-3">
              older {r.memory_id_a.slice(0, 8)} ↔ newer {r.memory_id_b.slice(0, 8)}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => resolve(r.id, "newer_wins")}
                className="text-xs rounded-lg bg-[var(--accent)] px-3 py-1.5"
              >
                Keep newer
              </button>
              <button
                onClick={() => resolve(r.id, "older_wins")}
                className="text-xs rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/5"
              >
                Keep older
              </button>
              <button
                onClick={() => resolve(r.id, "both_kept")}
                className="text-xs rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/5"
              >
                Keep both
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
