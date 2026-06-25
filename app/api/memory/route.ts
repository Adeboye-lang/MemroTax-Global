import { NextResponse } from "next/server";
import { semantic, procedural, decay } from "../../../lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET ?vertical=career&layer=semantic|procedural&includeArchived=1 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const vertical = url.searchParams.get("vertical");
    const layer = url.searchParams.get("layer") ?? "semantic";
    const includeArchived = url.searchParams.get("includeArchived") === "1";
    if (!vertical) return NextResponse.json({ error: "vertical required" }, { status: 400 });

    if (layer === "procedural") {
      return NextResponse.json({ layer, items: await procedural.getAllPatterns(vertical) });
    }

    const rows = includeArchived ? await semantic.getAll(vertical) : await semantic.getActive(vertical);
    const now = new Date();
    const items = rows.map((m) => ({
      ...m,
      confidenceNow: decay.decayedConfidence(
        m.vertical, m.category, m.confidence, m.lastReinforced, m.pinned, now,
      ),
    }));
    return NextResponse.json({ layer, items });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

/** POST { action: 'pin'|'unpin'|'reinforce', id } */
export async function POST(req: Request) {
  try {
    const { action, id } = await req.json();
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    if (action === "pin") await semantic.setPinned(id, true);
    else if (action === "unpin") await semantic.setPinned(id, false);
    else if (action === "reinforce") await semantic.reinforce(id);
    else return NextResponse.json({ error: "unknown action" }, { status: 400 });
    return NextResponse.json({ ok: true, memory: await semantic.getById(id) });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
