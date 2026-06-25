"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useVerticals } from "./VerticalProvider";

const ICONS: Record<string, string> = {
  briefcase: "💼", "git-branch": "🌿", "heart-pulse": "❤️‍🩹",
  users: "👥", rocket: "🚀", "trending-up": "📈", "heart-handshake": "🤝",
  "graduation-cap": "🎓", plane: "✈️", scale: "⚖️", newspaper: "📰",
  "user-search": "🧭", "briefcase-business": "📊", "git-merge": "🔱",
  mic: "🎙️", clapperboard: "🎬", "book-open": "📖", flower: "🌷",
  "life-buoy": "🛟", globe: "🌍", house: "🏠", sun: "🌅",
};

const NAV = [
  { href: "/demo", label: "Demo walkthrough", icon: "🎬" },
  { href: "/", label: "Chat", icon: "💬" },
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/insights", label: "Insights", icon: "✨" },
  { href: "/memory/inspector", label: "Inspector", icon: "🔬" },
  { href: "/memory/time", label: "Time Machine", icon: "⏳" },
  { href: "/memory/lab", label: "Memory Lab", icon: "🧪" },
  { href: "/capture", label: "Capture", icon: "📸" },
  { href: "/memory/contradictions", label: "Contradictions", icon: "⚖︎" },
];

export function Sidebar() {
  const { verticals, active, setActive, loading } = useVerticals();
  const pathname = usePathname();
  const enabled = verticals.filter((v) => v.enabled);
  const scaffolded = verticals.filter((v) => !v.enabled);

  return (
    <aside className="w-64 shrink-0 border-r border-white/8 h-screen sticky top-0 flex flex-col gap-5 p-5 overflow-y-auto">
      <div className="flex items-center gap-2.5">
        <div className="h-8 w-8 rounded-xl btn-accent grid place-items-center text-sm font-bold">P</div>
        <div>
          <div className="text-[0.95rem] font-semibold tracking-tight leading-none">Praxis</div>
          <div className="text-[0.62rem] text-[var(--muted-2)] tracking-wide mt-0.5">memory substrate</div>
        </div>
      </div>

      <div>
        <div className="label mb-2">Active vertical</div>
        <div className="flex flex-col gap-1">
          {loading && <div className="text-sm text-[var(--muted)]">Loading…</div>}
          {enabled.map((v) => {
            const isActive = v.id === active;
            return (
              <button
                key={v.id}
                onClick={() => setActive(v.id)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-[var(--accent)]/20 to-[var(--accent-2)]/10 border border-[var(--accent)]/40 text-white"
                    : "border border-transparent hover:bg-white/5 text-[var(--muted)]"
                }`}
              >
                <span>{ICONS[v.icon] ?? "▣"}</span>
                <span className="flex-1">{v.displayName}</span>
                <span className="text-[0.62rem] tabular-nums opacity-70">{v.score}</span>
              </button>
            );
          })}
        </div>
      </div>

      <nav>
        <div className="label mb-2">Navigate</div>
        <div className="flex flex-col gap-0.5">
          {NAV.map((n) => {
            const isActive = pathname === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${
                  isActive ? "bg-white/8 text-white" : "text-[var(--muted)] hover:bg-white/5"
                }`}
              >
                <span className="w-4 text-center text-xs opacity-80">{n.icon}</span>
                {n.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div>
        <div className="label mb-2">Scaffolded · {scaffolded.length}</div>
        <div className="flex flex-wrap gap-1">
          {scaffolded.map((v) => (
            <span
              key={v.id}
              title={`${v.displayName} — coming soon`}
              className="chip cursor-default"
            >
              {ICONS[v.icon] ?? "▣"} {v.displayName}
            </span>
          ))}
        </div>
        <div className="mt-2 text-[0.62rem] text-[var(--muted-2)] leading-relaxed">
          One engine, many domains. Promoting a vertical is a config flag.
        </div>
      </div>

      <div className="mt-auto text-[0.62rem] text-[var(--muted-2)]">
        Qwen Cloud · Track 1 MemoryAgent
      </div>
    </aside>
  );
}
