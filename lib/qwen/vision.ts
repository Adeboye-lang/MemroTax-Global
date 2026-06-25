/**
 * Qwen3-VL multimodal extraction (used by per-vertical multimodal adapters).
 *
 * Verticals decide the extraction schema (job post, lab result, code snippet);
 * this just runs the VL model over an image + instruction and returns JSON.
 * Stubbed-but-functional: wired to the compatible-mode endpoint with the VL key.
 */
import { extractJSON, QwenError } from "./client";

const BASE_URL =
  process.env.QWEN_BASE_URL ??
  "https://dashscope-intl.aliyuncs.com/compatible-mode/v1";
const VL_API_KEY = process.env.QWEN_VL_API_KEY ?? process.env.QWEN_API_KEY ?? "";
const VL_MODEL = process.env.QWEN_VL_MODEL ?? "qwen3-vl-plus";

/**
 * Extract structured fields from an image.
 * @param imageUrl  data: URL or public https URL of the image
 * @param instruction  what to extract + the JSON shape to return
 */
export async function extractFromImage<T = Record<string, unknown>>(
  imageUrl: string,
  instruction: string,
): Promise<T> {
  if (!VL_API_KEY) throw new QwenError("QWEN_VL_API_KEY is not set.");

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${VL_API_KEY}`,
    },
    body: JSON.stringify({
      model: VL_MODEL,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: instruction },
            { type: "image_url", image_url: { url: imageUrl } },
          ],
        },
      ],
      temperature: 0.2,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new QwenError(`Qwen-VL failed (${res.status}): ${text.slice(0, 500)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return extractJSON<T>(data.choices?.[0]?.message?.content ?? "");
}
