import { NextResponse } from "next/server";
import { retrieval } from "../../../lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET ?vertical=career&q=...&category=...  → retrieval trace (debug, no reflect) */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const vertical = url.searchParams.get("vertical");
    const q = url.searchParams.get("q");
    const category = url.searchParams.get("category") ?? undefined;
    if (!vertical || !q) return NextResponse.json({ error: "vertical and q required" }, { status: 400 });

    const results = await retrieval.retrieve(vertical, q, { category, noReflect: true });
    return NextResponse.json({
      query: q,
      results: results.map((m) => ({
        id: m.id, statement: m.statement, category: m.category,
        similarity: m.similarity, confidenceNow: m.confidenceNow, salience: m.salience, score: m.score,
      })),
      contextBlock: retrieval.toContextBlock(results),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
