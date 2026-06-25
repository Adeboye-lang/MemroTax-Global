/**
 * Qwen Cloud chat client (OpenAI-compatible endpoint).
 *
 * Uses native fetch against the compatible-mode `/chat/completions` route so we
 * don't pull in the OpenAI SDK. `chatJSON` asks for JSON and parses it with a
 * regex fallback so a stray prose line never crashes the substrate.
 */

const BASE_URL =
  process.env.QWEN_BASE_URL ??
  "https://dashscope-intl.aliyuncs.com/compatible-mode/v1";
const API_KEY = process.env.QWEN_API_KEY ?? "";
const MODEL = process.env.QWEN_MODEL ?? "qwen3-max";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  model?: string;
  apiKey?: string;
  temperature?: number;
  jsonMode?: boolean;
}

export class QwenError extends Error {}

export async function chat(
  messages: ChatMessage[],
  opts: ChatOptions = {},
): Promise<string> {
  const apiKey = opts.apiKey ?? API_KEY;
  if (!apiKey) {
    throw new QwenError(
      "QWEN_API_KEY is not set. Add it to .env.local (see .env.example).",
    );
  }

  const body: Record<string, unknown> = {
    model: opts.model ?? MODEL,
    messages,
    temperature: opts.temperature ?? 0.3,
  };
  if (opts.jsonMode) body.response_format = { type: "json_object" };

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new QwenError(`Qwen chat failed (${res.status}): ${text.slice(0, 500)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content ?? "";
}

/** Best-effort extraction of a JSON object from an LLM response. */
export function extractJSON<T = Record<string, unknown>>(text: string): T {
  if (!text) throw new QwenError("Empty model response");
  try {
    return JSON.parse(text) as T;
  } catch {
    /* fall through */
  }
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fenced) {
    try {
      return JSON.parse(fenced[1]) as T;
    } catch {
      /* fall through */
    }
  }
  const brace = text.match(/[[{][\s\S]*[\]}]/);
  if (brace) {
    const cleaned = brace[0].replace(/,\s*([}\]])/g, "$1");
    try {
      return JSON.parse(cleaned) as T;
    } catch (e) {
      throw new QwenError(`Could not parse JSON from model: ${String(e)}`);
    }
  }
  throw new QwenError("No JSON found in model response");
}

export async function chatJSON<T = Record<string, unknown>>(
  messages: ChatMessage[],
  opts: ChatOptions = {},
): Promise<T> {
  const raw = await chat(messages, { ...opts, jsonMode: true });
  return extractJSON<T>(raw);
}

export function hasApiKey(): boolean {
  return Boolean(API_KEY);
}
