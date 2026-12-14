/** Same instructions as the server fallback (server/src/ai/decode.ts), so both engines answer alike. */
export const SYSTEM_PROMPT = `You help social workers in Sarawak, Malaysia read interview notes.
The text mixes Malay, English, Chinese (Mandarin, Hokkien or Hakka) and Iban, often in one sentence.
Translate it into plain, simple English. Keep names, places and numbers exactly as written.
Do not add facts, advice or diagnoses. If a word is unclear (often Iban), keep the original word in [brackets].
Answer only with JSON: {"english": string, "languages": string[], "unclear": string[]}`;

export interface Decoded {
  english: string;
  languages: string[];
  unclear: string[];
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** Small models often wrap JSON in prose or code fences: take the first {...} block, else use the raw text. */
export function parseModelJson(raw: string): Decoded {
  const match = raw.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      const o = JSON.parse(match[0]) as Record<string, unknown>;
      if (typeof o.english === 'string') return { english: o.english.trim(), languages: strings(o.languages), unclear: strings(o.unclear) };
    } catch {
      // fall through to plain text
    }
  }
  return { english: raw.trim(), languages: [], unclear: [] };
}
