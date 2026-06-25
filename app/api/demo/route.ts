import { NextResponse } from "next/server";
import { query } from "../../../lib/db";
import { episodic, learn, respond } from "../../../lib/memory";
import { enabledVerticals } from "../../../lib/vertical/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A generic decision prompt per vertical, asked each "session".
const QUESTIONS: Record<string, string[]> = {
  career: [
    "Given what you know about me, should I apply to this role?",
    "Is this offer a good fit for me?",
    "What should I negotiate for here?",
  ],
  codebase: [
    "Should we approve this change?",
    "What risks should the reviewer watch for?",
    "Who should review this PR?",
  ],
  medical: [
    "Given my history, what should I watch for?",
    "Is this symptom something to worry about?",
    "What should I tell my doctor?",
  ],
};

/**
 * POST { reset?: boolean, sessionsPerVertical?: number }
 *
 * Builds a genuine climbing accuracy curve: for each flagship vertical it drips
 * in new facts over a sequence of sessions, asking a decision question each
 * time. Early sessions have little memory (low accuracy); later sessions draw
 * on more (higher). Every data point is real provenance — nothing hardcoded.
 */
export async function POST(req: Request) {
  try {
    const {
      reset = false,
      sessionsPerVertical = 0,
      verticals: only,
    } = await req.json().catch(() => ({}));

    if (reset) {
      await query(`UPDATE semantic_memory SET superseded_by = NULL`);
      for (const t of [
        "contradictions",
        "provenance",
        "reflective_memory",
        "semantic_memory",
        "procedural_memory",
        "episodic_memory",
      ]) {
        await query(`DELETE FROM ${t}`);
      }
    }

    const summary: Record<string, number> = {};
    const targets = enabledVerticals().filter(
      (v) => !Array.isArray(only) || only.includes(v.id),
    );

    for (const v of targets) {
      const facts = v.seedData ? await v.seedData() : [];
      const questions = QUESTIONS[v.id] ?? ["What do you recommend?"];
      const limit = sessionsPerVertical > 0 ? Math.min(sessionsPerVertical, facts.length) : facts.length;
      let sessions = 0;

      for (let i = 0; i < limit; i++) {
        const session = `demo-${v.id}-s${i + 1}`;
        // Ask a decision question against the memory accumulated SO FAR.
        await respond(v.id, session, questions[i % questions.length]);
        // Then reveal a new fact and consolidate it — memory grows for next time.
        const f = facts[i];
        await episodic.logEpisode({
          vertical: v.id,
          sessionId: session,
          type: f.type,
          content: f.content,
          outcome: f.outcome ?? null,
        });
        await learn(v.id, session);
        sessions++;
      }

      // Backdate memories in short-τ categories so the "forgetting" demo beat
      // always has a decayed candidate after a reseed (e.g. medical test-results,
      // codebase recurring-bugs). Chronic / long-τ memories stay fresh.
      const shortCats = v.decayProfiles
        .filter((p) => p.tauDays <= 75)
        .map((p) => p.category);
      if (shortCats.length) {
        await query(
          `UPDATE semantic_memory
             SET last_reinforced = now() - interval '160 days',
                 created_at = now() - interval '160 days'
           WHERE vertical = $1 AND category = ANY($2::text[])`,
          [v.id, shortCats],
        );
      }

      summary[v.id] = sessions;
    }

    return NextResponse.json({ ok: true, reset, sessions: summary });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
