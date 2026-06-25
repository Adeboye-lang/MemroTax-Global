"use client";

import { useEffect, useState } from "react";
import { useVerticals } from "../../components/VerticalProvider";

export default function InsightsPage() {
  const { active } = useVerticals();
  const [briefing, setBriefing] = useState<string[]>([]);
  const [cross, setCross] = useState<{ headline: string; detail: string; verticals: string[] }[]>([]);
  const [proactive, setProactive] = useState<{ pattern: string; evidence: string; suggestion: string }[]>([]);
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  async function run(kind: "briefing" | "cross-vertical" | "proactive") {
    setLoading((s) => ({ ...s, [kind]: true }));
    try {
      const qs = kind === "proactive" ? `?type=proactive&vertical=${active}` : `?type=${kind}`;
      const d = await (await fetch(`/api/insight${qs}`, { cache: "no-store" })).json();
      if (kind === "briefing") setBriefing(d.bullets ?? []);
      if (kind === "cross-vertical") setCross(d.insights ?? []);
      if (kind === "proactive") setProactive(d.patterns ?? []);
    } finally {
      setLoading((s) => ({ ...s, [kind]: false }));
    }
  }

  useEffect(() => { run("briefing"); /* eslint-disable-next-line */ }, []);

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Insights</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          What the substrate has noticed — across every domain it remembers.
        </p>
      </div>

      {/* Morning briefing */}
      <section className="panel p-5 animate-fadeup">
        <div className="flex items-center justify-between mb-3">
          <div className="label">🌅 Morning briefing</div>
          <button onClick={() => run("briefing")} disabled={loading.briefing} className="text-xs btn-ghost rounded-lg px-2.5 py-1">
            {loading.briefing ? "…" : "Refresh"}
          </button>
        </div>
        <ul className="flex flex-col gap-2">
          {briefing.map((b, i) => (
            <li key={i} className="text-sm flex gap-2"><span className="text-[var(--accent)]">•</span>{b}</li>
          ))}
          {!loading.briefing && briefing.length === 0 && (
            <li className="text-sm text-[var(--muted)]">No recent activity to brief on yet.</li>
          )}
        </ul>
      </section>

      {/* Cross-vertical insight */}
      <section className="panel p-5 animate-fadeup">
        <div className="flex items-center justify-between mb-1">
          <div className="label">🔗 Cross-vertical correlations</div>
          <button onClick={() => run("cross-vertical")} disabled={loading["cross-vertical"]} className="text-xs btn-ghost rounded-lg px-2.5 py-1">
            {loading["cross-vertical"] ? "Analyzing…" : "Find correlations"}
          </button>
        </div>
        <p className="text-xs text-[var(--muted)] mb-3">Only a platform can see across domains. This is the moment.</p>
        <div className="flex flex-col gap-3">
          {cross.map((c, i) => (
            <div key={i} className="rounded-xl border border-[var(--accent)]/25 bg-[var(--accent)]/5 p-3">
              <div className="text-sm font-medium">{c.headline}</div>
              <div className="text-sm text-[var(--muted)] mt-1">{c.detail}</div>
              <div className="flex gap-1 mt-2">{c.verticals?.map((v) => <span key={v} className="chip">{v}</span>)}</div>
            </div>
          ))}
          {!loading["cross-vertical"] && cross.length === 0 && (
            <div className="text-sm text-[var(--muted)]">Run it once you have memory in 2+ verticals.</div>
          )}
        </div>
      </section>

      {/* Proactive surfacing */}
      <section className="panel p-5 animate-fadeup">
        <div className="flex items-center justify-between mb-3">
          <div className="label">📡 Proactive patterns · {active}</div>
          <button onClick={() => run("proactive")} disabled={loading.proactive} className="text-xs btn-ghost rounded-lg px-2.5 py-1">
            {loading.proactive ? "Scanning…" : "Scan"}
          </button>
        </div>
        <div className="flex flex-col gap-3">
          {proactive.map((p, i) => (
            <div key={i} className="rounded-xl border border-white/8 p-3">
              <div className="text-sm font-medium">{p.pattern}</div>
              <div className="text-xs text-[var(--muted)] mt-1">{p.evidence}</div>
              <div className="text-xs mt-1.5"><span className="text-[var(--accent)]">→ </span>{p.suggestion}</div>
            </div>
          ))}
          {!loading.proactive && proactive.length === 0 && (
            <div className="text-sm text-[var(--muted)]">No strong patterns surfaced yet. Add more sessions.</div>
          )}
        </div>
      </section>
    </div>
  );
}
