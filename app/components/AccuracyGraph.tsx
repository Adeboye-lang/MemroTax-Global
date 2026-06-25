"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { Point } from "./AccuracyChart";

// recharts breaks server prerender, so load it client-only.
const AccuracyChart = dynamic(() => import("./AccuracyChart"), {
  ssr: false,
  loading: () => (
    <div className="h-48 grid place-items-center text-sm text-[var(--muted)]">Loading chart…</div>
  ),
});

export function AccuracyGraph({ vertical }: { vertical?: string }) {
  const [series, setSeries] = useState<Point[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const qs = vertical ? `?vertical=${vertical}` : "";
    fetch(`/api/analytics${qs}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setSeries(d.series ?? []))
      .finally(() => setLoading(false));
  }, [vertical]);

  return (
    <div className="panel p-4">
      <div className="label mb-1">Accuracy over sessions</div>
      <div className="text-xs text-[var(--muted)] mb-3">
        Memory-driven (climbing) vs memory-less baseline (flat) — computed from real
        provenance.
      </div>
      {loading ? (
        <div className="h-48 grid place-items-center text-sm text-[var(--muted)]">Loading…</div>
      ) : series.length === 0 ? (
        <div className="h-48 grid place-items-center text-sm text-[var(--muted)]">
          No sessions yet — chat or seed to populate.
        </div>
      ) : (
        <AccuracyChart series={series} />
      )}
    </div>
  );
}
