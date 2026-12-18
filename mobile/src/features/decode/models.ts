/**
 * Small multilingual models that run on a mid-range Android phone with llama.rn (GGUF, 4-bit).
 * Both are Apache-2.0 and download without an account. Gemma 3 1B is stronger on Malay but its download is
 * gated behind accepting Google's licence on Hugging Face, so it is not offered as a one-tap download.
 * None of these has been trained much on Iban: expect Iban words to come back in [brackets].
 */
export interface ModelInfo {
  id: string;
  label: string;
  size: string;
  url: string;
  file: string;
  /** Size in MB, to add up a download with the speech model. */
  mb: number;
  /** Shown first and marked as recommended. */
  recommended?: boolean;
  /** Set false while a model has no file in the phone format to download yet. */
  available?: boolean;
}

export const MODELS: ModelInfo[] = [
  {
    // Mesolitica's Qwen2.5 0.5B fine-tuned on Malaysian instructions (Manglish, Mandarin, Sarawak Malay and
    // other state dialects). Mesolitica only publishes safetensors, so .github/workflows/mesolitica-gguf.yml
    // converts it to a 4-bit GGUF and attaches it to this repo's models-v1 release. Its page names no licence.
    id: 'mesolitica-0.5b',
    label: 'Mesolitica Malaysian 0.5B (made for Malaysian speech)',
    size: 'about 490 MB',
    mb: 490,
    url: 'https://github.com/scholar45b-web/safevoice_hpapp/releases/download/models-v1/malaysian-qwen2.5-0.5b-instruct-q4_k_m.gguf',
    file: 'malaysian-qwen2.5-0.5b-instruct-q4_k_m.gguf',
    recommended: true,
  },
  {
    id: 'qwen2.5-0.5b',
    label: 'Qwen2.5 0.5B (fast, basic)',
    size: 'about 400 MB',
    mb: 400,
    url: 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf',
    file: 'qwen2.5-0.5b-instruct-q4_k_m.gguf',
  },
  {
    id: 'qwen2.5-1.5b',
    label: 'Qwen2.5 1.5B (better, for 6 GB RAM or more)',
    size: 'about 1.1 GB',
    mb: 1100,
    url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
    file: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
  },
];

/** Phones with this much RAM or more get the 1.5B model by default. */
export const BIG_MODEL_RAM = 6 * 1024 ** 3;

export const canDownload = (m: ModelInfo) => m.available !== false;

/** The model to suggest for a phone with `totalMemory` bytes of RAM (null when the phone doesn't say). */
export function defaultModelId(totalMemory: number | null | undefined): string {
  const recommended = MODELS.find((m) => m.recommended && canDownload(m));
  if (recommended) return recommended.id;
  // Android reports a little under the RAM on the box (6 GB shows as about 5.5 GB), so allow 10% slack.
  return totalMemory != null && totalMemory >= BIG_MODEL_RAM * 0.9 ? 'qwen2.5-1.5b' : 'qwen2.5-0.5b';
}

/** The chosen model, or the default for this phone's RAM when none is chosen yet or it can't be downloaded. */
export const modelById = (id: string | null | undefined, totalMemory?: number | null): ModelInfo =>
  MODELS.find((m) => m.id === id && canDownload(m)) ?? MODELS.find((m) => m.id === defaultModelId(totalMemory))!;

/** Total download for a translator model plus speech to text, e.g. "about 550 MB". */
export function bundleSize(m: ModelInfo): string {
  const mb = m.mb + SPEECH_MODEL.mb;
  return mb >= 1000 ? `about ${(mb / 1000).toFixed(2).replace(/0$/, '')} GB` : `about ${mb} MB`;
}

/**
 * Speech-to-text for recordings, run on the phone with whisper.rn (whisper.cpp). Whisper "small" (5-bit) is
 * MIT-licensed, downloads without an account and is much better at Malay than "base" for a little more space;
 * it takes roughly as long as the recording on a mid-range phone. Iban is not one of its languages, so Iban
 * speech comes out as the nearest Malay-like spelling for the translator to keep in [brackets].
 */
export const SPEECH_MODEL: ModelInfo = {
  id: 'whisper-small',
  label: 'Whisper small (speech to text)',
  size: 'about 190 MB',
  mb: 190,
  url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin',
  file: 'ggml-whisper-small-q5_1.bin',
};
