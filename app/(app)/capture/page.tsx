"use client";

import { useState } from "react";
import { useVerticals } from "../../components/VerticalProvider";

const HINTS: Record<string, string> = {
  career: "Drop a job-post screenshot — Qwen-VL extracts title, comp, location, requirements.",
  medical: "Drop a lab-result image — Qwen-VL extracts panel values and flags.",
  codebase: "Drop a code snippet image — Qwen-VL extracts language, purpose, concerns.",
};

export default function CapturePage() {
  const { active, refresh } = useVerticals();
  const [imageUrl, setImageUrl] = useState("");
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [stored, setStored] = useState(false);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { const url = String(reader.result); setImageUrl(url); setPreview(url); };
    reader.readAsDataURL(file);
  }

  async function extract(store: boolean) {
    if (!imageUrl) return;
    setBusy(true); setResult(null); setStored(false);
    try {
      const d = await (await fetch("/api/multimodal", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ vertical: active, imageUrl, store }),
      })).json();
      setResult(d.extracted ?? { error: d.error });
      setStored(Boolean(d.stored));
      if (store) refresh();
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">📸 Multimodal Capture</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          {HINTS[active] ?? "Drop an image — Qwen-VL extracts structured fields for this vertical."}
        </p>
      </div>

      <div className="panel p-5 mb-5">
        <div className="flex flex-col gap-3">
          <label className="rounded-xl border border-dashed border-white/15 p-6 text-center cursor-pointer hover:border-[var(--accent)]/50 transition-colors">
            <input type="file" accept="image/*" onChange={onFile} className="hidden" />
            <div className="text-sm text-[var(--muted)]">Click to choose an image, or paste a URL below</div>
          </label>
          <input
            value={imageUrl.startsWith("data:") ? "" : imageUrl}
            onChange={(e) => { setImageUrl(e.target.value); setPreview(e.target.value); }}
            placeholder="https://… image URL"
            className="rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2 text-sm outline-none focus:border-[var(--accent)]/50"
          />
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="preview" className="max-h-56 rounded-lg border border-white/10 object-contain" />
          )}
          <div className="flex gap-2">
            <button onClick={() => extract(false)} disabled={busy || !imageUrl} className="btn-ghost rounded-lg px-4 py-2 text-sm">
              {busy ? "Reading…" : "Extract"}
            </button>
            <button onClick={() => extract(true)} disabled={busy || !imageUrl} className="btn-accent rounded-lg px-4 py-2 text-sm">
              Extract & remember
            </button>
          </div>
        </div>
      </div>

      {result && (
        <div className="panel p-5 animate-fadeup">
          <div className="flex items-center justify-between mb-2">
            <div className="label">Extracted fields</div>
            {stored && <span className="chip text-emerald-300">saved to memory</span>}
          </div>
          <pre className="text-xs whitespace-pre-wrap text-[var(--muted)] overflow-x-auto">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
