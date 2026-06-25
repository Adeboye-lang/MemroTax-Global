import { NextResponse } from "next/server";
import { semantic } from "../../../../lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH /api/memory/:id  { statement } — manual edit. */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const { statement } = await req.json();
    if (!statement) return NextResponse.json({ error: "statement required" }, { status: 400 });
    const updated = await semantic.updateStatement(id, statement);
    return NextResponse.json({ ok: true, memory: updated });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

/** DELETE /api/memory/:id — manual delete. */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    await semantic.deleteMemory(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
