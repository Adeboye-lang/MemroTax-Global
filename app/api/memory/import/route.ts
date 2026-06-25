import { NextResponse } from "next/server";
import { semantic } from "../../../../lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST { vertical, semantic: [{statement, category, confidence?, pinned?}] } */
export async function POST(req: Request) {
  try {
    const { vertical, semantic: facts } = await req.json();
    if (!vertical || !Array.isArray(facts))
      return NextResponse.json({ error: "vertical and semantic[] required" }, { status: 400 });
    let imported = 0;
    for (const f of facts) {
      if (!f?.statement || !f?.category) continue;
      await semantic.importMemory(vertical, f);
      imported += 1;
    }
    return NextResponse.json({ ok: true, imported });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
