/**
 * Qwen embeddings (text-embedding-v3) via the OpenAI-compatible endpoint.
 * Dimension is fixed at QWEN_EMBED_DIM (1024) to match the VECTOR(1024) schema.
 */
import { QwenError } from "./client";

const BASE_URL =
  process.env.QWEN_BASE_URL ??
  "https://dashscope-intl.aliyuncs.com/compatible-mode/v1";
// Embeddings reuse the reasoning key unless a dedicated one is provided.
const API_KEY = process.env.QWEN_EMBED_API_KEY ?? process.env.QWEN_API_KEY ?? "";
const MODEL = process.env.QWEN_EMBED_MODEL ?? "text-embedding-v3";
export const EMBED_DIM = Number(process.env.QWEN_EMBED_DIM ?? 1024);

export async function embed(input: string): Promise<number[]> {
  const [vec] = await embedBatch([input]);
  return vec;
}

export async function embedBatch(inputs: string[]): Promise<number[][]> {
  if (inputs.length === 0) return [];
  if (!API_KEY) {
    throw new QwenError("QWEN_API_KEY (for embeddings) is not set.");
  }

  const res = await fetch(`${BASE_URL}/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      input: inputs,
      dimensions: EMBED_DIM,
      encoding_format: "float",
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new QwenError(
      `Qwen embeddings failed (${res.status}): ${text.slice(0, 500)}`,
    );
  }

  const data = (await res.json()) as {
    data?: { embedding: number[]; index: number }[];
  };
  const rows = (data.data ?? []).sort((a, b) => a.index - b.index);
  if (rows.length !== inputs.length) {
    throw new QwenError(
      `Embedding count mismatch: got ${rows.length}, expected ${inputs.length}`,
    );
  }
  return rows.map((r) => r.embedding);
}
