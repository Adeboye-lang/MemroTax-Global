import { NextResponse } from "next/server";
import { query } from "../../../lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Accuracy-over-sessions, computed from REAL provenance rows (not hardcoded).
 *
 * Per session we look at the memories that actually contributed to the agent's
 * outputs (provenance.contributing_memories): how many were used and their
 * average confidence. The "accuracy" proxy rewards using more, higher-confidence
 * memory — it climbs as the substrate accumulates knowledge across sessions.
 *
 * The baseline is a flat line at the cold-start value: a memory-less agent never
 * improves, modelling the RAG plateau.
 */
interface SessionRow {
  session_id: string;
  first_seen: string;
  outputs: number;
  avg_mem: number;
  avg_conf: number;
}

function accuracy(avgMem: number, avgConf: number): number {
  // saturating in memory count, scaled by confidence; 0..100
  const breadth = 1 - Math.exp(-avgMem / 3);
  return Math.round(100 * (0.35 + 0.65 * avgConf * breadth));
}

export async function GET(req: Request) {
  try {
    const vertical = new URL(req.url).searchParams.get("vertical");

    const res = await query<SessionRow>(
      `SELECT session_id,
              min(created_at) AS first_seen,
              count(*)        AS outputs,
              avg(jsonb_array_length(contributing_memories)) AS avg_mem,
              avg(COALESCE((
                SELECT avg((e->>'confidence')::float)
                FROM jsonb_array_elements(contributing_memories) e
              ), 0)) AS avg_conf
         FROM provenance
        ${vertical ? "WHERE vertical = $1" : ""}
        GROUP BY session_id
        ORDER BY first_seen ASC`,
      vertical ? [vertical] : [],
    );

    const sessions = res.rows.map((r, i) => {
      const avgMem = Number(r.avg_mem ?? 0);
      const avgConf = Number(r.avg_conf ?? 0);
      return {
        index: i + 1,
        sessionId: r.session_id,
        outputs: Number(r.outputs),
        memoriesUsed: Number(avgMem.toFixed(2)),
        avgConfidence: Number(avgConf.toFixed(3)),
        accuracy: accuracy(avgMem, avgConf),
      };
    });

    const baseline = sessions.length ? sessions[0].accuracy : 35;
    return NextResponse.json({
      vertical: vertical ?? "all",
      baseline,
      series: sessions.map((s) => ({ ...s, baseline })),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
