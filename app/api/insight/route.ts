import { NextResponse } from "next/server";
import { semantic, episodic } from "../../../lib/memory";
import { chatJSON } from "../../../lib/qwen/client";
import { enabledVerticals, getVertical } from "../../../lib/vertical/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET ?type=cross-vertical | briefing | proactive [&vertical=]
 *
 *  - cross-vertical: correlate memories ACROSS verticals (the killer demo) —
 *    "your career stress patterns correlate with the medical headache memories."
 *  - briefing: a 3-bullet morning briefing of what was learned about the user.
 *  - proactive: surface a vertical-specific pattern ("4× rejected for missing X").
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const type = url.searchParams.get("type") ?? "briefing";

    if (type === "cross-vertical") {
      const blocks: string[] = [];
      for (const v of enabledVerticals()) {
        const mems = await semantic.getActive(v.id);
        if (mems.length)
          blocks.push(`# ${v.displayName}\n${mems.map((m) => `- [${m.category}] ${m.statement}`).join("\n")}`);
      }
      const out = await chatJSON<{ insights: { headline: string; detail: string; verticals: string[] }[] }>(
        [
          {
            role: "system",
            content:
              "You analyze a user's memories that span MULTIPLE life domains. Find genuine, non-obvious correlations BETWEEN domains (e.g. career stress ↔ health symptoms). Only surface correlations actually supported by the memories. Return JSON: {\"insights\":[{\"headline\":string,\"detail\":string,\"verticals\":string[]}]}. Empty array if none are well-supported.",
          },
          { role: "user", content: blocks.join("\n\n") || "(no memories)" },
        ],
        { temperature: 0.4 },
      );
      return NextResponse.json({ type, insights: out.insights ?? [] });
    }

    if (type === "proactive") {
      const vertical = url.searchParams.get("vertical");
      if (!vertical) return NextResponse.json({ error: "vertical required" }, { status: 400 });
      const v = getVertical(vertical);
      const mems = await semantic.getActive(vertical);
      const eps = await episodic.getRecentEpisodes(vertical, 40);
      const out = await chatJSON<{ patterns: { pattern: string; evidence: string; suggestion: string }[] }>(
        [
          {
            role: "system",
            content: `You proactively surface repeating patterns for the ${v.displayName} domain (e.g. "rejected 4× for missing distributed-systems depth", "3rd headache this month, all post-meeting"). Use only what's supported. Return JSON: {"patterns":[{"pattern":string,"evidence":string,"suggestion":string}]}.`,
          },
          {
            role: "user",
            content: `MEMORIES:\n${mems.map((m) => `- [${m.category}] ${m.statement}`).join("\n")}\n\nRECENT EVENTS:\n${eps.map((e) => `- [${e.type}${e.outcome ? ":" + e.outcome : ""}] ${e.content}`).join("\n")}`,
          },
        ],
        { temperature: 0.4 },
      );
      return NextResponse.json({ type, vertical, patterns: out.patterns ?? [] });
    }

    // briefing (default)
    const blocks: string[] = [];
    for (const v of enabledVerticals()) {
      const eps = await episodic.getRecentEpisodes(v.id, 8);
      if (eps.length)
        blocks.push(`# ${v.displayName}\n${eps.map((e) => `- ${e.content}`).join("\n")}`);
    }
    const out = await chatJSON<{ bullets: string[] }>(
      [
        {
          role: "system",
          content:
            "Write a concise 'morning briefing': exactly 3 short bullets summarizing what was recently learned about the user across all their domains. Return JSON: {\"bullets\":[string,string,string]}.",
        },
        { role: "user", content: blocks.join("\n\n") || "(no recent activity)" },
      ],
      { temperature: 0.4 },
    );
    return NextResponse.json({ type: "briefing", bullets: out.bullets ?? [] });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
