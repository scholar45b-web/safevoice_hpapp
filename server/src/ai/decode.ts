/**
 * Fallback "decode" for mixed-language transcripts (Malay / English / Chinese / Iban) when the phone cannot run
 * its on-device model. Calls any OpenAI-compatible chat API: DeepSeek's hosted API, or a local Ollama server.
 *
 * Configured only through environment variables (never committed):
 *   LLM_BASE_URL   e.g. https://api.deepseek.com   or   http://localhost:11434/v1   (Ollama)
 *   LLM_MODEL      e.g. deepseek-chat              or   qwen2.5:1.5b
 *   LLM_API_KEY    the provider's key; leave empty for Ollama
 *   LLM_REDACT     "false" to turn off masking of IC and phone numbers (default on)
 */
import { z } from 'zod';

export interface LlmConfig {
  baseUrl: string;
  model: string;
  apiKey: string | null;
  redact: boolean;
  timeoutMs: number;
}

/** Read lazily so the server starts (and tests run) without any LLM configured. */
export function llmConfig(env: NodeJS.ProcessEnv = process.env): LlmConfig | null {
  const baseUrl = env.LLM_BASE_URL?.trim().replace(/\/+$/, '');
  const model = env.LLM_MODEL?.trim();
  if (!baseUrl || !model) return null;
  return {
    baseUrl,
    model,
    apiKey: env.LLM_API_KEY?.trim() || null,
    redact: env.LLM_REDACT !== 'false',
    timeoutMs: Number(env.LLM_TIMEOUT_MS ?? 45000),
  };
}

/** Mask Malaysian IC numbers and phone numbers before text leaves our server. */
export function redact(text: string): string {
  return text
    .replace(/\b\d{6}[-\s]?\d{2}[-\s]?\d{4}\b/g, '[IC]')
    .replace(/(?:\+?6?0)[\s-]?1\d[\s-]?\d{3,4}[\s-]?\d{4}\b/g, '[PHONE]')
    .replace(/\b0\d{1,2}[\s-]?\d{3,4}[\s-]?\d{4}\b/g, '[PHONE]');
}

export const SYSTEM_PROMPT = `You help social workers in Sarawak, Malaysia read interview notes.
The text mixes Malay, English, Chinese (Mandarin, Hokkien or Hakka) and Iban, often in one sentence.
Translate it into plain, simple English. Keep names, places and numbers exactly as written.
Do not add facts, advice or diagnoses. If a word is unclear (often Iban), keep the original word in [brackets].
Answer only with JSON: {"english": string, "languages": string[], "unclear": string[]}`;

export const decodeResultSchema = z.object({
  english: z.string(),
  languages: z.array(z.string()).default([]),
  unclear: z.array(z.string()).default([]),
});
export type DecodeResult = z.infer<typeof decodeResultSchema> & { model: string; redacted: boolean };

/** Small models sometimes wrap JSON in prose or code fences; take the first {...} block, else use the raw text. */
export function parseModelJson(raw: string): z.infer<typeof decodeResultSchema> {
  const match = raw.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      const parsed = decodeResultSchema.safeParse(JSON.parse(match[0]));
      if (parsed.success) return parsed.data;
    } catch {
      // fall through to plain text
    }
  }
  return { english: raw.trim(), languages: [], unclear: [] };
}

export class LlmError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function decodeText(text: string, cfg: LlmConfig, hint?: string): Promise<DecodeResult> {
  const input = cfg.redact ? redact(text) : text;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: hint ? `Context: ${hint}\n\nText:\n${input}` : input },
        ],
      }),
    });
    if (!res.ok) throw new LlmError(502, `Language model returned ${res.status}`);
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = body.choices?.[0]?.message?.content;
    if (!content) throw new LlmError(502, 'Language model gave an empty answer');
    return { ...parseModelJson(content), model: cfg.model, redacted: cfg.redact };
  } catch (err) {
    if (err instanceof LlmError) throw err;
    throw new LlmError(504, 'Language model did not answer in time');
  } finally {
    clearTimeout(timer);
  }
}
