"use client";

import { useEffect, useState } from "react";
import { useVerticals } from "../../../components/VerticalProvider";

interface Mem { id: string; statement: string; category: string; confidenceNow: number; }

export default function MemoryLabPage() {
  const { active } = useVerticals();

  // Natural-language query
  const [q, setQ] = useState("what did I think about comp 3 months ago?");
  const [daysAgo, setDaysAgo] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [usedMems, setUsedMems] = useState<Mem[]>([]);
  const [qBusy, setQBusy] = useState(false);

  // Counterfactual
  const [mems, setMems] = useState<Mem[]>([]);
  const [excludeId, setExcludeId] = useState("");
  const [cfMessage, setCfMessage] = useState("What should I prioritize right now?");
  const [cf, setCf] = useState<{ withMemory: string; withoutMemory: string; excludedMemory: { statement: string } | null } | null>(null);
  const [cfBusy, setCfBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/memory?vertical=${active}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { setMems(d.items ?? []); setExcludeId(d.items?.[0]?.id ?? ""); });
    setAnswer(null); setCf(null);
  }, [active]);

  async function ask() {
    setQBusy(true); setAnswer(null);
    try {
      const d = await (await fetch("/api/query", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ vertical: active, q, daysAgo }),
      })).json();
      setAnswer(d.answer ?? d.error ?? ""); setUsedMems(d.memories ?? []);
    } finally { setQBusy(false); }
  }

  async function runCounterfactual() {
    if (!excludeId) return;
    setCfBusy(true); setCf(null);
    try {
      const d = await (await fetch("/api/counterfactual", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ vertical: active, message: cfMessage, excludeMemoryId: excludeId }),
      })).json();
      setCf(d);
    } finally { setCfBusy(false); }
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">🧪 Memory Lab</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Query memory in natural language, or run counterfactuals — “what if you forgot X?”
        </p>
      </div>

      {/* NL query */}
      <section className="panel p-5">
        <div className="label mb-3">Natural-language memory query · {active}</div>
        <div className="flex gap-2 mb-3">
          <input value={q} onChange={(e) => setQ(e.target.value)}
            className="flex-1 rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2 text-sm outline-none focus:border-[var(--accent)]/50" />
          <select value={daysAgo} onChange={(e) => setDaysAgo(Number(e.target.value))}
            className="rounded-lg bg-white/[0.04] border border-white/10 px-2 text-sm outline-none">
            <option value={0}>now</option>
            <option value={30}>30d ago</option>
            <option value={60}>60d ago</option>
            <option value={90}>90d ago</option>
          </select>
          <button onClick={ask} disabled={qBusy} className="btn-accent rounded-lg px-4 text-sm">{qBusy ? "…" : "Ask"}</button>
        </div>
        {answer && (
          <div className="rounded-xl border border-white/8 p-3 animate-fadeup">
            <div className="text-sm whitespace-pre-wrap">{answer}</div>
            {usedMems.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-3">
                {usedMems.map((m) => <span key={m.id} className="chip">{m.category}</span>)}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Counterfactual */}
      <section className="panel p-5">
        <div className="label mb-3">Counterfactual — forget a memory</div>
        <div className="flex flex-col gap-2 mb-3">
          <select value={excludeId} onChange={(e) => setExcludeId(e.target.value)}
            className="rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2 text-sm outline-none">
            {mems.map((m) => <option key={m.id} value={m.id}>{m.statement.slice(0, 70)}</option>)}
          </select>
          <div className="flex gap-2">
            <input value={cfMessage} onChange={(e) => setCfMessage(e.target.value)}
              className="flex-1 rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2 text-sm outline-none focus:border-[var(--accent)]/50" />
            <button onClick={runCounterfactual} disabled={cfBusy || !excludeId} className="btn-accent rounded-lg px-4 text-sm">{cfBusy ? "…" : "Compare"}</button>
          </div>
        </div>
        {cf && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 animate-fadeup">
            <div className="rounded-xl border border-[var(--accent)]/25 p-3">
              <div className="label mb-2 text-[var(--accent)]">With memory</div>
              <div className="text-sm whitespace-pre-wrap">{cf.withMemory}</div>
            </div>
            <div className="rounded-xl border border-white/8 p-3 opacity-80">
              <div className="label mb-2">Without “{cf.excludedMemory?.statement?.slice(0, 40)}…”</div>
              <div className="text-sm whitespace-pre-wrap">{cf.withoutMemory}</div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
