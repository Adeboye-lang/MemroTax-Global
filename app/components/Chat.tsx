"use client";

import { useRef, useState } from "react";
import { useVerticals } from "./VerticalProvider";
import { WhyDialog } from "./WhyDialog";

interface Msg {
  role: "user" | "assistant";
  content: string;
  provenanceId?: string | null;
  memoriesUsed?: number;
}

export function Chat({ vertical }: { vertical?: string }) {
  const { active, refresh } = useVerticals();
  const v = vertical ?? active;

  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [memoryOn, setMemoryOn] = useState(true);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<string | null>(null);
  const [compare, setCompare] = useState<{ on: string; off: string } | null>(null);
  const sessionRef = useRef<string>(`s-${Date.now()}`);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          vertical: v,
          sessionId: sessionRef.current,
          message: text,
          memoryOn,
        }),
      });
      const data = await res.json();
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: data.answer ?? data.error ?? "(no response)",
          provenanceId: data.provenanceId,
          memoriesUsed: data.memoriesUsed?.length ?? 0,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function runCompare() {
    const text = input.trim();
    if (!text || busy) return;
    setBusy(true);
    setCompare(null);
    try {
      const [onRes, offRes] = await Promise.all([
        fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ vertical: v, message: text, memoryOn: true }),
        }).then((r) => r.json()),
        fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ vertical: v, message: text, memoryOn: false }),
        }).then((r) => r.json()),
      ]);
      setCompare({
        on: onRes.answer ?? onRes.error ?? "",
        off: offRes.answer ?? offRes.error ?? "",
      });
    } finally {
      setBusy(false);
    }
  }

  async function consolidate() {
    setBusy(true);
    try {
      await fetch("/api/verticals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          vertical: v,
          action: "learn",
          sessionId: sessionRef.current,
        }),
      });
      refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col h-screen">
      <div className="flex items-center justify-between border-b border-white/8 px-6 py-4">
        <div>
          <div className="label">Chat · {v}</div>
          <div className="text-sm text-[var(--muted)]">
            Same engine, memory-aware. Ask something vague.
          </div>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <span className={memoryOn ? "text-white" : "text-[var(--muted)]"}>Memory</span>
            <button
              onClick={() => setMemoryOn((x) => !x)}
              className={`relative h-5 w-9 rounded-full transition-colors ${
                memoryOn ? "bg-[var(--accent)]" : "bg-white/15"
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
                  memoryOn ? "left-4.5" : "left-0.5"
                }`}
                style={{ left: memoryOn ? "1.125rem" : "0.125rem" }}
              />
            </button>
          </label>
          <button
            onClick={consolidate}
            disabled={busy}
            className="text-xs rounded-lg border border-white/10 px-3 py-1.5 text-[var(--muted)] hover:bg-white/5 disabled:opacity-40"
          >
            Consolidate → memory
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
        {messages.length === 0 && !compare && (
          <div className="text-sm text-[var(--muted)] max-w-md">
            Try: <span className="text-white">“Should I take this remote fintech offer?”</span> with
            memory on vs off, then hit <span className="text-white">Compare</span>.
          </div>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-2xl ${m.role === "user" ? "self-end" : "self-start"}`}
          >
            <div
              className={`rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-[var(--accent)]/20 border border-[var(--accent)]/30"
                  : "panel"
              }`}
            >
              {m.content}
            </div>
            {m.role === "assistant" && (
              <div className="mt-1.5 flex items-center gap-3 text-[0.7rem] text-[var(--muted)]">
                {typeof m.memoriesUsed === "number" && (
                  <span>{m.memoriesUsed} memories used</span>
                )}
                {m.provenanceId && (
                  <button
                    onClick={() => setWhy(m.provenanceId!)}
                    className="rounded border border-white/10 px-2 py-0.5 hover:bg-white/5 hover:text-white"
                  >
                    Why?
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        {compare && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="panel p-4">
              <div className="label mb-2 text-[var(--accent)]">Memory ON</div>
              <div className="text-sm whitespace-pre-wrap">{compare.on}</div>
            </div>
            <div className="panel p-4 opacity-80">
              <div className="label mb-2">Memory OFF (baseline)</div>
              <div className="text-sm whitespace-pre-wrap">{compare.off}</div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-white/8 p-4">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={2}
            placeholder={`Message the ${v} agent…`}
            className="flex-1 resize-none rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2 text-sm outline-none focus:border-[var(--accent)]/50"
          />
          <div className="flex flex-col gap-2">
            <button
              onClick={send}
              disabled={busy}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-medium disabled:opacity-40"
            >
              {busy ? "…" : "Send"}
            </button>
            <button
              onClick={runCompare}
              disabled={busy}
              className="rounded-xl border border-white/10 px-4 py-1.5 text-xs text-[var(--muted)] hover:bg-white/5 disabled:opacity-40"
            >
              Compare
            </button>
          </div>
        </div>
      </div>

      {why && <WhyDialog provenanceId={why} onClose={() => setWhy(null)} />}
    </div>
  );
}
