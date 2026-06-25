"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useVerticals } from "../../components/VerticalProvider";

interface Beat {
  title: string;
  say: string; // narration / what to say
  click: string; // what to do on the opened view
  href: string;
  vertical?: string; // set active vertical before navigating
}

const BEATS: Beat[] = [
  {
    title: "One substrate, three agents",
    say: "Praxis is a memory substrate. Here it is powering three different agents from one engine — each with its own climbing accuracy curve.",
    click: "Point at the three health scores and the three climbing curves.",
    href: "/dashboard",
  },
  {
    title: "Personalized decision + Why",
    say: "A vague prompt becomes a personalized decision. Click ‘Why?’ to see the exact memories that drove the answer.",
    click: "Ask “Should I take this remote fintech offer?”, then click Why on the reply.",
    href: "/",
    vertical: "career",
  },
  {
    title: "Same UI, different domain",
    say: "Switch to the codebase agent. Totally different domain — same memory architecture working underneath.",
    click: "Ask “Should we approve this change?” — note it recalls conventions and the recurring N+1 bug.",
    href: "/vertical/codebase",
    vertical: "codebase",
  },
  {
    title: "Forgetting in action",
    say: "The medical agent shows timely forgetting: a resolved acute test result has decayed, while chronic conditions and allergies persist.",
    click: "Show the stale CBC result in ‘About to forget’ at ~3%, vs asthma/allergy still near 100%.",
    href: "/memory/inspector",
    vertical: "medical",
  },
  {
    title: "Cross-vertical insight",
    say: "Only a platform can do this: Praxis correlates patterns ACROSS domains — career stress against health symptoms.",
    click: "Click ‘Find correlations’ and read the cross-vertical insight.",
    href: "/insights",
  },
  {
    title: "Memory on vs off",
    say: "Same prompt, memory on versus off — generic answer versus a personalized one. Visceral proof the memory matters.",
    click: "Type a prompt and hit ‘Compare’ to show both answers side by side.",
    href: "/",
    vertical: "career",
  },
  {
    title: "Contradiction inbox",
    say: "When beliefs conflict, newer wins by default but never silently — the conflict surfaces here for the user to resolve.",
    click: "Resolve an open contradiction live (keep newer / older / both).",
    href: "/memory/contradictions",
    vertical: "career",
  },
  {
    title: "Time Machine",
    say: "Finally, rewind. Reconstruct exactly what the agent knew on any past date — and watch the answer change.",
    click: "Drag the slider back 60–90 days and hit Recall.",
    href: "/memory/time",
    vertical: "career",
  },
];

export default function DemoPage() {
  const router = useRouter();
  const { setActive, refresh } = useVerticals();
  const [i, setI] = useState(0);
  const [reseedState, setReseedState] = useState<string>("");

  const beat = BEATS[i];

  function openBeat(b: Beat) {
    if (b.vertical) setActive(b.vertical);
    router.push(b.href);
  }

  async function reseed() {
    const steps: Array<{ label: string; body: Record<string, unknown> }> = [
      { label: "career", body: { reset: true, verticals: ["career"] } },
      { label: "codebase", body: { reset: false, verticals: ["codebase"] } },
      { label: "medical", body: { reset: false, verticals: ["medical"] } },
    ];
    for (const s of steps) {
      setReseedState(`Seeding ${s.label}… (this calls Qwen, ~1–3 min each)`);
      try {
        await fetch("/api/demo", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(s.body),
        });
      } catch {
        // client fetch may time out while the server keeps working — that's ok
      }
    }
    setReseedState("Done — data reseeded.");
    refresh();
    setTimeout(() => setReseedState(""), 4000);
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">🎬 90-second Demo</h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            A guided, repeatable walkthrough. Each beat opens the real product.
          </p>
        </div>
        <button onClick={reseed} className="text-xs btn-ghost rounded-lg px-3 py-2">
          Reset &amp; reseed
        </button>
      </div>

      {reseedState && (
        <div className="panel p-3 mb-5 text-sm text-[var(--muted)] animate-fadeup">{reseedState}</div>
      )}

      {/* progress dots */}
      <div className="flex items-center gap-1.5 mb-6">
        {BEATS.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setI(idx)}
            className={`h-1.5 rounded-full transition-all ${
              idx === i ? "w-8 bg-[var(--accent)]" : "w-4 bg-white/15 hover:bg-white/30"
            }`}
          />
        ))}
      </div>

      <div className="panel p-6 animate-fadeup" key={i}>
        <div className="label mb-2">
          Beat {i + 1} / {BEATS.length}
        </div>
        <h2 className="text-2xl font-semibold tracking-tight mb-4">{beat.title}</h2>

        <div className="rounded-xl border border-[var(--accent)]/20 bg-[var(--accent)]/5 p-4 mb-4">
          <div className="label mb-1 text-[var(--accent)]">Say</div>
          <p className="text-[0.95rem] leading-relaxed">{beat.say}</p>
        </div>

        <div className="rounded-xl border border-white/8 p-4 mb-5">
          <div className="label mb-1">Do</div>
          <p className="text-sm text-[var(--muted)]">{beat.click}</p>
        </div>

        <div className="flex items-center justify-between">
          <button
            onClick={() => setI((x) => Math.max(0, x - 1))}
            disabled={i === 0}
            className="btn-ghost rounded-lg px-4 py-2 text-sm disabled:opacity-30"
          >
            ← Prev
          </button>
          <button onClick={() => openBeat(beat)} className="btn-accent rounded-xl px-5 py-2 text-sm font-medium">
            Open this view →
          </button>
          <button
            onClick={() => setI((x) => Math.min(BEATS.length - 1, x + 1))}
            disabled={i === BEATS.length - 1}
            className="btn-ghost rounded-lg px-4 py-2 text-sm disabled:opacity-30"
          >
            Next →
          </button>
        </div>
      </div>

      <div className="mt-4 text-center text-[0.7rem] text-[var(--muted-2)]">
        Tip: open this page on a second monitor as a teleprompter while you drive the product.
      </div>
    </div>
  );
}
