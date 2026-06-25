import { NextResponse } from "next/server";
import { provenance } from "../../../../lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/provenance/:id  → the "Why?" trace for one agent output */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params; // Next 16: params is a Promise
    const record = await provenance.getProvenance(id);
    if (!record) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json(record);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
