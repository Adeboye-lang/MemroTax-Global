import { NextResponse } from "next/server";
import { semantic } from "../../../lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET ?vertical=&threshold=0.3 → memories at risk of being forgotten soon. */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const vertical = url.searchParams.get("vertical");
    const threshold = Number(url.searchParams.get("threshold") ?? 0.3);
    if (!vertical) return NextResponse.json({ error: "vertical required" }, { status: 400 });
    const candidates = await semantic.getForgettingCandidates(vertical, threshold);
    return NextResponse.json({
      candidates: candidates.map((m) => ({
        id: m.id,
        statement: m.statement,
        category: m.category,
        confidenceNow: m.confidenceNow,
        lastReinforced: m.lastReinforced,
      })),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

/** POST { id, decision: 'keep'|'pin'|'decay' } — resolve a forgetting preview. */
export async function POST(req: Request) {
  try {
    const { id, decision } = await req.json();
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    if (decision === "keep") await semantic.reinforce(id); // refresh decay clock
    else if (decision === "pin") await semantic.setPinned(id, true);
    else if (decision === "decay") await semantic.setArchived(id, true); // let it go now
    else return NextResponse.json({ error: "unknown decision" }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
