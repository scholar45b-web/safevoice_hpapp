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

/** Same instructions as the phone's on-device engine (mobile/src/features/decode/prompt.ts). */
export const SYSTEM_PROMPT = `You help social workers in Sarawak, Malaysia read interview notes.
The text mixes Malay, English, Chinese (Mandarin, Hokkien or Hakka) and Iban, often in one sentence.
It may be split into parts marked [Block 1], [Block 2] and so on, each about one minute of the interview.
Translate it into plain, simple English. Keep names, places and numbers exactly as written.
Then sum it up as short statements, one fact each, such as "Client's name is ..." or "Two children live at home",
and give for each the number of the block it came from (0 if there are no blocks).
Do not add facts, advice or diagnoses. If a word is unclear (often Iban), keep the original word in [brackets].
Answer only with JSON: {"english": string, "statements": [{"text": string, "block": number}], "languages": string[], "unclear": string[]}`;

/** One overview line. A bare string, or a block that is not a whole number, counts as block 0 (unknown). */
const statementSchema = z.union([
  z.string().trim().min(1).transform((text) => ({ text, block: 0 })),
  z.object({
    text: z.string().trim().min(1),
    block: z.coerce.number().catch(0).transform((b) => (Number.isInteger(b) && b > 0 ? b : 0)),
  }),
]);

export const decodeResultSchema = z.object({
  english: z.string(),
  // Drop malformed lines one by one rather than failing the whole answer.
  statements: z
    .array(z.unknown())
    .default([])
    .transform((list) => list.flatMap((s) => {
      const r = statementSchema.safeParse(s);
      return r.success ? [r.data] : [];
    })),
  languages: z.array(z.string()).default([]),
  unclear: z.array(z.string()).default([]),
});

/** When the model gives no statements, one line per sentence of its English. "RM 1.50" stays in one piece. */
export function sentences(english: string): { text: string; block: number }[] {
  const out: { text: string; block: number }[] = [];
  let words: string[] = [];
  for (const w of english.split(/\s+/).filter(Boolean)) {
    words.push(w);
    if (/[.!?]["')\]]?$/.test(w)) {
      out.push({ text: words.join(' '), block: 0 });
      words = [];
    }
  }
  if (words.length) out.push({ text: words.join(' '), block: 0 });
  return out;
}
export type DecodeResult = z.infer<typeof decodeResultSchema> & { model: string; redacted: boolean };

/** Small models sometimes wrap JSON in prose or code fences; take the first {...} block, else use the raw text. */
export function parseModelJson(raw: string): z.infer<typeof decodeResultSchema> {
  const match = raw.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      const parsed = decodeResultSchema.safeParse(JSON.parse(match[0]));
      if (parsed.success) {
        const d = parsed.data;
        return { ...d, english: d.english.trim(), statements: d.statements.length ? d.statements : sentences(d.english.trim()) };
      }
    } catch {
      // fall through to plain text
    }
  }
  const english = raw.trim();
  return { english, statements: sentences(english), languages: [], unclear: [] };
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
