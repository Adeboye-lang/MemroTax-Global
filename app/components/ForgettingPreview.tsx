"use client";

import { useCallback, useEffect, useState } from "react";
import { useVerticals } from "./VerticalProvider";

interface Candidate {
  id: string;
  statement: string;
  category: string;
  confidenceNow: number;
  lastReinforced: string;
}

export function ForgettingPreview({ vertical }: { vertical?: string }) {
  const { active, refresh } = useVerticals();
  const v = vertical ?? active;
  const [items, setItems] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/forgetting?vertical=${v}&threshold=0.35`, { cache: "no-store" });
      const d = await r.json();
      setItems(d.candidates ?? []);
    } finally {
      setLoading(false);
    }
  }, [v]);

  useEffect(() => { load(); }, [load]);

  async function decide(id: string, decision: string) {
    await fetch("/api/forgetting", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, decision }),
    });
    load();
    refresh();
  }

  if (!loading && items.length === 0) return null;

  return (
    <div className="panel p-4 animate-fadeup">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-amber-400">⏳</span>
        <div className="label">About to forget</div>
      </div>
      <div className="text-xs text-[var(--muted)] mb-3">
        These memories have decayed and will be archived soon. Keep, pin, or let them go.
      </div>
      <div className="flex flex-col gap-2">
        {items.map((m) => (
          <div key={m.id} className="rounded-xl border border-white/8 p-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="text-sm truncate">{m.statement}</div>
              <div className="text-[0.65rem] text-[var(--muted-2)] mt-0.5">
                {m.category} · {(m.confidenceNow * 100).toFixed(0)}% confidence left
              </div>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button onClick={() => decide(m.id, "keep")} className="text-xs rounded-lg btn-ghost px-2.5 py-1">Keep</button>
              <button onClick={() => decide(m.id, "pin")} className="text-xs rounded-lg btn-ghost px-2.5 py-1">📌 Pin</button>
              <button onClick={() => decide(m.id, "decay")} className="text-xs rounded-lg btn-ghost px-2.5 py-1 hover:!text-rose-300">Let go</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
