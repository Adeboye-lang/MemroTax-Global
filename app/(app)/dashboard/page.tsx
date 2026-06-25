"use client";

import Link from "next/link";
import { useVerticals } from "../../components/VerticalProvider";
import { AccuracyGraph } from "../../components/AccuracyGraph";

const ICONS: Record<string, string> = {
  briefcase: "💼",
  "git-branch": "🌿",
  "heart-pulse": "❤️‍🩹",
};

function scoreColor(s: number) {
  if (s >= 70) return "text-emerald-400";
  if (s >= 40) return "text-amber-400";
  return "text-rose-400";
}

export default function DashboardPage() {
  const { verticals, loading, setActive } = useVerticals();
  const enabled = verticals.filter((v) => v.enabled);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Multi-vertical Dashboard</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          One memory substrate powering {enabled.length} agents. Each gets its own scope, its own
          memory, its own climbing accuracy curve.
        </p>
      </div>

      {loading && <div className="text-sm text-[var(--muted)]">Loading…</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {enabled.map((v) => (
          <div key={v.id} className="panel p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">{ICONS[v.icon] ?? "▣"}</span>
                <span className="font-medium">{v.displayName}</span>
              </div>
              <div className={`text-2xl font-semibold tabular-nums ${scoreColor(v.score)}`}>
                {v.score}
              </div>
            </div>
            <div className="text-[0.7rem] text-[var(--muted)] mb-3">memory health score</div>
            <div className="h-1.5 rounded bg-white/8 overflow-hidden mb-4">
              <div
                className="h-full bg-[var(--accent)]"
                style={{ width: `${v.score}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center mb-4">
              <Stat label="memories" value={v.activeMemories} />
              <Stat label="avg conf" value={`${Math.round(v.avgConfidence * 100)}%`} />
              <Stat label="patterns" value={v.patterns} />
            </div>
            <Link
              href={`/vertical/${v.id}`}
              onClick={() => setActive(v.id)}
              className="block text-center text-xs rounded-lg border border-white/10 px-3 py-2 hover:bg-white/5"
            >
              Open {v.displayName} →
            </Link>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {enabled.map((v) => (
          <AccuracyGraph key={v.id} vertical={v.id} />
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-white/[0.03] py-2">
      <div className="text-sm font-semibold tabular-nums">{value}</div>
      <div className="text-[0.6rem] text-[var(--muted)]">{label}</div>
    </div>
  );
}
