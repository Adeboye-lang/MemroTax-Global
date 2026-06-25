import { NextResponse } from "next/server";
import { semantic, procedural } from "../../../../lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET ?vertical= → export all memories for a vertical as JSON. */
export async function GET(req: Request) {
  try {
    const vertical = new URL(req.url).searchParams.get("vertical");
    if (!vertical) return NextResponse.json({ error: "vertical required" }, { status: 400 });
    const sem = await semantic.getAll(vertical);
    const proc = await procedural.getAllPatterns(vertical);
    return NextResponse.json(
      {
        vertical,
        exportedAt: new Date().toISOString(),
        semantic: sem.map((m) => ({
          statement: m.statement,
          category: m.category,
          confidence: m.confidence,
          pinned: m.pinned,
          archived: m.archived,
        })),
        procedural: proc.map((p) => ({
          triggerPattern: p.triggerPattern,
          actionPattern: p.actionPattern,
          successCount: p.successCount,
          attemptCount: p.attemptCount,
        })),
      },
      { headers: { "Content-Disposition": `attachment; filename="praxis-${vertical}.json"` } },
    );
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
