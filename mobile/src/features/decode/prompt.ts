/** Same instructions as the server fallback (server/src/ai/decode.ts), so both engines answer alike. */
export const SYSTEM_PROMPT = `You help social workers in Sarawak, Malaysia read interview notes.
The text mixes Malay, English, Chinese (Mandarin, Hokkien or Hakka) and Iban, often in one sentence.
It may be split into parts marked [Block 1], [Block 2] and so on, each about one minute of the interview.
Translate it into plain, simple English. Keep names, places and numbers exactly as written.
Then sum it up as short statements, one fact each, such as "Client's name is ..." or "Two children live at home",
and give for each the number of the block it came from (0 if there are no blocks).
Common Sarawak Malay words: kamek = I, kitak = you, sidak = they, kamek orang = we, mok = want, sik = not,
nang = really, polah = do or make, nyaman = nice or tasty, nangga = look, kinek = now, dolok = before, kenak = get,
madah = say or tell, pegi = go, bini = wife, laki = husband, anak = child, duit = money, rumah = house.
Every line of "english" and every statement must be in English, never in Malay.
Example: "kamek mok makan ayam" -> {"english": "I want to eat chicken.", "statements": [{"text": "The client wants to eat chicken.", "block": 0}], "languages": ["Sarawak Malay"], "unclear": []}
Do not add facts, advice or diagnoses. If a word is unclear (often Iban), keep the original word in [brackets].
Answer only with JSON: {"english": string, "statements": [{"text": string, "block": number}], "languages": string[], "unclear": string[]}`;

export interface Statement {
  text: string;
  /** Block number it came from (1-based), or 0 when the model could not say. */
  block: number;
}

export interface Decoded {
  english: string;
  statements: Statement[];
  languages: string[];
  unclear: string[];
  /** Set when the phone model's answer still looks like Malay rather than English. */
  warning?: string;
}

/** A second, simpler ask used when a small model echoes the Malay back instead of translating it. */
export const RETRY_PROMPT = `Translate the user's text into simple English. It is Malaysian or Sarawak Malay, maybe mixed with English.
kamek = I, kitak = you, sidak = they, mok = want, sik = not, polah = do, madah = say, pegi = go.
Answer with the English translation only, nothing else.`;

const ENGLISH = new Set('the a an is are was were to of and i you he she they we it want wants not no eat go have has my your their this that with for in on at be do does said says'.split(' '));
const MALAY = new Set(
  'saya aku kamek kitak sidak dia kita kami nak mok makan tak sik tidak ada dan yang ke di dengan ini itu sudah dah mau mahu pergi pegi rumah anak duit nang polah madah bah juak'.split(' '),
);
const words = (t: string) => t.toLowerCase().match(/[a-z']+/g) ?? [];

/** True when an "English" answer is really Malay: more Malay than English words, or a copy of the input. */
export function looksUntranslated(input: string, english: string): boolean {
  const w = words(english);
  if (!w.length) return true;
  const inWords = new Set(words(input));
  if (w.every((x) => inWords.has(x))) return true;
  const en = w.filter((x) => ENGLISH.has(x)).length;
  const ms = w.filter((x) => MALAY.has(x)).length;
  return ms > en;
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

function statements(v: unknown): Statement[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((s): Statement[] => {
    if (typeof s === 'string' && s.trim()) return [{ text: s.trim(), block: 0 }];
    if (!s || typeof s !== 'object') return [];
    const o = s as Record<string, unknown>;
    if (typeof o.text !== 'string' || !o.text.trim()) return [];
    const b = Number(o.block);
    return [{ text: o.text.trim(), block: Number.isInteger(b) && b > 0 ? b : 0 }];
  });
}

/** When the model gives no statements, one line per sentence of its English is still easier to check. */
export function sentences(english: string): Statement[] {
  const out: Statement[] = [];
  let words: string[] = [];
  for (const w of english.split(/\s+/).filter(Boolean)) {
    words.push(w);
    // A sentence ends at a word ending in . ! or ?, so "RM 1.50" stays in one piece.
    if (/[.!?]["')\]]?$/.test(w)) {
      out.push({ text: words.join(' '), block: 0 });
      words = [];
    }
  }
  if (words.length) out.push({ text: words.join(' '), block: 0 });
  return out;
}

/** Small models often wrap JSON in prose or code fences: take the first {...} block, else use the raw text. */
export function parseModelJson(raw: string): Decoded {
  const match = raw.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      const o = JSON.parse(match[0]) as Record<string, unknown>;
      if (typeof o.english === 'string') {
        const english = o.english.trim();
        const list = statements(o.statements);
        return { english, statements: list.length ? list : sentences(english), languages: strings(o.languages), unclear: strings(o.unclear) };
      }
    } catch {
      // fall through to plain text
    }
  }
  const english = raw.trim();
  return { english, statements: sentences(english), languages: [], unclear: [] };
}
