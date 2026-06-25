import { NextResponse } from "next/server";
import { retrieval } from "../../../lib/memory";
import { chat } from "../../../lib/qwen/client";
import { getVertical } from "../../../lib/vertical/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Counterfactual mode — "what if you forgot X?". Answers the same prompt twice:
 * once with full memory, once with a chosen memory removed. Shows how a single
 * memory changes the decision.
 * POST { vertical, message, excludeMemoryId }
 */
export async function POST(req: Request) {
  try {
    const { vertical, message, excludeMemoryId } = await req.json();
    if (!vertical || !message || !excludeMemoryId)
      return NextResponse.json({ error: "vertical, message, excludeMemoryId required" }, { status: 400 });
    const v = getVertical(vertical);

    const memories = await retrieval.retrieve(vertical, message, { noReflect: true, tokenBudget: 1000 });
    const without = memories.filter((m) => m.id !== excludeMemoryId);
    const excluded = memories.find((m) => m.id === excludeMemoryId);

    async function answer(mem: typeof memories) {
      return chat(
        [
          { role: "system", content: `${v.systemPrompt}\n\nWhat you remember:\n${retrieval.toContextBlock(mem)}` },
          { role: "user", content: message },
        ],
        { temperature: 0.3 },
      );
    }

    const [withMem, withoutMem] = await Promise.all([answer(memories), answer(without)]);
    return NextResponse.json({
      excludedMemory: excluded ? { id: excluded.id, statement: excluded.statement } : null,
      withMemory: withMem,
      withoutMemory: withoutMem,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
