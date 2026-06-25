import { NextResponse } from "next/server";
import { respond, respondWithoutMemory } from "@/lib/memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
    try {
        const { vertical, sessionId, message, memoryOn = true } = await req.json();
        if (!vertical || !message) {
            return NextResponse.json({ error: "vertical and message are required"}, { status: 400 });
        }
        
        if (memoryOn === false) {
            const answer = await respondWithoutMemory(vertical, message);
            return NextResponse.json({ answer, memoriesUsed: [], provenanceId: null, memoryOn: false });
        }

        const session = sessionId || `s=${Date.now()}`;
        const r = await respond(vertical, session, message);
        return NextResponse.json({
            answer: r.answer,
            sessionId: session,
            memoriesUsed: r.memoriesUsed.map((m) => ({
                id: m.id,
                statement: m.statement,
                category: m.category,
                confidence: m.confidenceNow,
                score: m.score,
            })),
            provenanceId: r.provenanceId,
            memoryOn: true,
        });
    } catch (err) {
        return NextResponse.json({ error: String(err) }, { status: 500 });
    } 
}
