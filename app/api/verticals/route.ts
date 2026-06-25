import { NextResponse } from "next/server";
import { listVerticals, getVertical } from "../../../lib/vertical/registry";
import { semantic, procedural, decay } from "../../../lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Simple 0–100 health score: breadth (memory count) + trust (avg live confidence). */
async function healthScore(verticalId: string): Promise<{
  score: number;
  activeMemories: number;
  avgConfidence: number;
  patterns: number;
}> {
  const active = await semantic.getActive(verticalId);
  const patterns = (await procedural.getAllPatterns(verticalId)).length;
  const now = new Date();
  const confs = active.map((m) =>
    decay.decayedConfidence(m.vertical, m.category, m.confidence, m.lastReinforced, m.pinned, now),
  );
  const avg = confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : 0;
  // breadth saturates ~20 memories; blend 60% trust / 40% breadth.
  const breadth = 1 - Math.exp(-active.length / 12);
  const score = Math.round((0.6 * avg + 0.4 * breadth) * 100);
  return { score, activeMemories: active.length, avgConfidence: Number(avg.toFixed(3)), patterns };
}

export async function GET() {
  const out = [];
  for (const v of listVerticals()) {
    const health = v.enabled
      ? await healthScore(v.id)
      : { score: 0, activeMemories: 0, avgConfidence: 0, patterns: 0 };
    out.push({
      id: v.id,
      displayName: v.displayName,
      icon: v.icon,
      description: v.description,
      enabled: v.enabled,
      categories: v.semanticCategories.map((c) => c.id),
      ...health,
    });
  }
  return NextResponse.json({ verticals: out });
}

/** POST { vertical, action: 'seed' | 'learn', sessionId? } */
export async function POST(req: Request) {
  try {
    const { vertical, action, sessionId } = await req.json();
    const v = getVertical(vertical);

    if (action === "seed") {
      if (!v.seedData) return NextResponse.json({ error: "vertical has no seedData" }, { status: 400 });
      const episodes = await v.seedData();
      const { episodic, learn } = await import("../../../lib/memory");
      const session = sessionId || `seed-${Date.now()}`;
      for (const e of episodes) {
        await episodic.logEpisode({
          vertical, sessionId: session, type: e.type, content: e.content, outcome: e.outcome ?? null,
        });
      }
      const learned = await learn(vertical, session);
      return NextResponse.json({ seeded: episodes.length, learned: learned.semantic.inserted.length, patterns: learned.patterns });
    }

    if (action === "learn") {
      const { learn } = await import("../../../lib/memory");
      if (!sessionId) return NextResponse.json({ error: "sessionId required for learn" }, { status: 400 });
      const learned = await learn(vertical, sessionId);
      return NextResponse.json({ learned: learned.semantic.inserted.length, patterns: learned.patterns });
    }

    if (action === "forget") {
      // Run the forgetting daemon: archive memories whose live confidence has
      // decayed below threshold (unless pinned). Archived ≠ deleted.
      const archived = await semantic.runForgettingDaemon(vertical);
      return NextResponse.json({ archived: archived.length, ids: archived });
    }

    return NextResponse.json({ error: "unknown action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
