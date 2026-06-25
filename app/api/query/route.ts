import { NextResponse } from "next/server";
import { retrieval } from "../../../lib/memory";
import { chat } from "../../../lib/qwen/client";
import { getVertical } from "../../../lib/vertical/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Natural-language memory query — "what did I think about remote work 3 months
 * ago?". Retrieves (optionally as-of a past date) and answers grounded in memory.
 * POST { vertical, q, daysAgo? }
 */
export async function POST(req: Request) {
  try {
    const { vertical, q, daysAgo = 0 } = await req.json();
    if (!vertical || !q) return NextResponse.json({ error: "vertical and q required" }, { status: 400 });
    const v = getVertical(vertical);
    const asOf = daysAgo ? new Date(Date.now() - daysAgo * 86_400_000) : undefined;

    const memories = await retrieval.retrieve(vertical, q, { asOf, noReflect: true, tokenBudget: 1000 });
    const answer = await chat(
      [
        {
          role: "system",
          content: `${v.systemPrompt}\n\nAnswer the user's question about their own memory STRICTLY from these stored memories${asOf ? ` (as they stood on ${asOf.toDateString()})` : ""}:\n${retrieval.toContextBlock(memories)}\n\nIf the memories don't cover it, say so plainly.`,
        },
        { role: "user", content: q },
      ],
      { temperature: 0.2 },
    );

    return NextResponse.json({
      answer,
      asOf: asOf?.toISOString() ?? null,
      memories: memories.map((m) => ({
        id: m.id, statement: m.statement, category: m.category, confidenceNow: m.confidenceNow,
      })),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
