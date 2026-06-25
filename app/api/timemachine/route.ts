import { NextResponse } from "next/server";
import { retrieval } from "../../../lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET ?vertical=&q=&daysAgo=30 → what the agent knew on a past date.
 * Reconstructs retrieval as-of that date: only memories created by then, with
 * their confidence decayed to that point in time.
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const vertical = url.searchParams.get("vertical");
    const q = url.searchParams.get("q") || "what do you know about me?";
    const daysAgo = Number(url.searchParams.get("daysAgo") ?? 0);
    if (!vertical) return NextResponse.json({ error: "vertical required" }, { status: 400 });

    const asOf = new Date(Date.now() - daysAgo * 86_400_000);
    const results = await retrieval.retrieve(vertical, q, { asOf, noReflect: true, tokenBudget: 1000 });
    return NextResponse.json({
      asOf: asOf.toISOString(),
      daysAgo,
      memories: results.map((m) => ({
        id: m.id,
        statement: m.statement,
        category: m.category,
        confidenceNow: m.confidenceNow,
      })),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
