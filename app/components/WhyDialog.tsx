"use client";

import { useEffect, useState } from "react";

interface ProvEntry {
  id: string;
  layer: string;
  confidence: number;
  score: number;
  statement?: string;
}
interface ProvRecord {
  id: string;
  vertical: string;
  sessionId: string;
  outputText: string;
  contributing: ProvEntry[];
  createdAt: string;
}

export function WhyDialog({
  provenanceId,
  onClose,
}: {
  provenanceId: string;
  onClose: () => void;
}) {
  const [record, setRecord] = useState<ProvRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/provenance/${provenanceId}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setRecord(d.error ? null : d))
      .finally(() => setLoading(false));
  }, [provenanceId]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="panel w-full max-w-lg max-h-[80vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="label">Why this answer</div>
            <div className="text-sm text-[var(--muted)]">
              Memories that contributed to this output
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[var(--muted)] hover:text-white text-sm"
          >
            ✕
          </button>
        </div>

        {loading && <div className="text-sm text-[var(--muted)]">Loading trace…</div>}
        {!loading && !record && (
          <div className="text-sm text-[var(--muted)]">No provenance found.</div>
        )}

        {record && (
          <div className="flex flex-col gap-3">
            {record.contributing.length === 0 && (
              <div className="text-sm text-[var(--muted)]">
                No memories contributed (cold start / memory off).
              </div>
            )}
            {record.contributing.map((e) => (
              <div key={e.id} className="rounded-xl border border-white/8 p-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[0.6rem] uppercase tracking-wider rounded bg-white/8 px-1.5 py-0.5 text-[var(--muted)]">
                    {e.layer}
                  </span>
                  <span className="text-[0.65rem] tabular-nums text-[var(--muted)]">
                    conf {(e.confidence * 100).toFixed(0)}% · score {e.score.toFixed(2)}
                  </span>
                </div>
                <div className="text-sm">{e.statement ?? e.id}</div>
                <div className="mt-2 h-1 rounded bg-white/8 overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)]"
                    style={{ width: `${Math.round(e.confidence * 100)}%` }}
                  />
                </div>
              </div>
            ))}
            <div className="mt-1 text-[0.65rem] text-[var(--muted)] font-mono break-all">
              provenance #{record.id}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
