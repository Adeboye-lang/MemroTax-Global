import { NextResponse } from "next/server";
import { extractFromImage } from "../../../lib/qwen/vision";
import { episodic, learn } from "../../../lib/memory";
import { getVertical } from "../../../lib/vertical/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Per-vertical extraction schema — the vertical decides what to pull from an image.
const INSTRUCTIONS: Record<string, string> = {
  career:
    "This is a screenshot of a job posting. Extract fields as JSON: {\"title\":string,\"company\":string,\"location\":string,\"remote\":string,\"comp\":string,\"requirements\":string[],\"summary\":string}.",
  medical:
    "This is a lab result image. Extract values as JSON: {\"panel\":string,\"results\":[{\"name\":string,\"value\":string,\"unit\":string,\"flag\":string}],\"summary\":string}.",
  codebase:
    "This is a code snippet image. Extract context as JSON: {\"language\":string,\"purpose\":string,\"concerns\":string[],\"summary\":string}.",
};

/**
 * POST { vertical, imageUrl (data: or https), store?: boolean, sessionId? }
 * Runs Qwen3-VL with the vertical's extraction schema; optionally logs the
 * extraction as an episode and consolidates it into memory.
 */
export async function POST(req: Request) {
  try {
    const { vertical, imageUrl, store = false, sessionId } = await req.json();
    if (!vertical || !imageUrl)
      return NextResponse.json({ error: "vertical and imageUrl required" }, { status: 400 });
    getVertical(vertical); // validate

    const instruction =
      INSTRUCTIONS[vertical] ??
      "Extract the key structured fields from this image as JSON, plus a 'summary' string.";
    const extracted = await extractFromImage(imageUrl, instruction);

    let learned = null;
    if (store) {
      const session = sessionId || `capture-${Date.now()}`;
      await episodic.logEpisode({
        vertical,
        sessionId: session,
        type: "event",
        content: `Captured via image: ${JSON.stringify(extracted)}`,
        metadata: { source: "multimodal" },
      });
      learned = await learn(vertical, session);
    }

    return NextResponse.json({
      extracted,
      stored: store,
      learned: learned ? { facts: learned.semantic.inserted.length } : null,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
