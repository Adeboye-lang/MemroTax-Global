"use client";

import { useCallback, useEffect, useState } from "react";
import { useVerticals } from "../../../components/VerticalProvider";

interface Mem { id: string; statement: string; category: string; confidenceNow: number; }

export default function TimeMachinePage() {
  const { active } = useVerticals();
  const [daysAgo, setDaysAgo] = useState(0);
  const [q, setQ] = useState("what do you know about me?");
  const [mems, setMems] = useState<Mem[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (days: number) => {
    setLoading(true);
    try {
      const d = await (await fetch(
        `/api/timemachine?vertical=${active}&q=${encodeURIComponent(q)}&daysAgo=${days}`,
        { cache: "no-store" },
      )).json();
      setMems(d.memories ?? []);
    } finally { setLoading(false); }
  }, [active, q]);

  useEffect(() => { load(daysAgo); /* eslint-disable-next-line */ }, [active]);

  const when = daysAgo === 0 ? "today" : `${daysAgo} days ago`;

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">⏳ Memory Time Machine</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Reconstruct what the <span className="text-white">{active}</span> agent knew on any past date —
          only memories that existed then, decayed to that point.
        </p>
      </div>

      <div className="panel p-5 mb-5">
        <div className="flex items-center justify-between mb-2">
          <div className="label">Rewind</div>
          <div className="text-sm tabular-nums">{when}</div>
        </div>
        <input
          type="range" min={0} max={120} value={daysAgo}
          onChange={(e) => setDaysAgo(Number(e.target.value))}
          onMouseUp={() => load(daysAgo)}
          onTouchEnd={() => load(daysAgo)}
          className="w-full accent-[var(--accent)]"
        />
        <div className="flex justify-between text-[0.62rem] text-[var(--muted-2)] mt-1">
          <span>now</span><span>120 days ago</span>
        </div>
        <div className="flex gap-2 mt-3">
          <input
            value={q} onChange={(e) => setQ(e.target.value)}
            className="flex-1 rounded-lg bg-white/[0.04] border border-white/10 px-3 py-1.5 text-sm outline-none focus:border-[var(--accent)]/50"
          />
          <button onClick={() => load(daysAgo)} className="btn-accent rounded-lg px-4 text-sm">Recall</button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {loading && <div className="text-sm text-[var(--muted)]">Reconstructing…</div>}
        {!loading && mems.length === 0 && (
          <div className="panel p-6 text-sm text-[var(--muted)]">Nothing was known {when}.</div>
        )}
        {mems.map((m) => (
          <div key={m.id} className="panel p-3 flex items-center gap-3 animate-fadeup">
            <span className="chip shrink-0">{m.category}</span>
            <span className="text-sm flex-1">{m.statement}</span>
            <span className="text-[0.65rem] tabular-nums text-[var(--muted)]">{(m.confidenceNow * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
