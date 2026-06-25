import { NextResponse } from "next/server";
import { reconciler } from "../../../lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET ?vertical=career  → open contradiction inbox */
export async function GET(req: Request) {
  try {
    const vertical = new URL(req.url).searchParams.get("vertical") ?? undefined;
    return NextResponse.json({ contradictions: await reconciler.listOpenContradictions(vertical) });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

/** POST { id, resolution: 'newer_wins'|'older_wins'|'both_kept' } */
export async function POST(req: Request) {
  try {
    const { id, resolution } = await req.json();
    if (!id || !resolution) return NextResponse.json({ error: "id and resolution required" }, { status: 400 });
    await reconciler.resolveContradiction(id, resolution);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
