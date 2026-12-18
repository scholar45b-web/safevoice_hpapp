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
}

export const MODELS: ModelInfo[] = [
  {
    id: 'qwen2.5-0.5b',
    label: 'Qwen2.5 0.5B (fast, basic)',
    size: 'about 400 MB',
    url: 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf',
    file: 'qwen2.5-0.5b-instruct-q4_k_m.gguf',
  },
  {
    id: 'qwen2.5-1.5b',
    label: 'Qwen2.5 1.5B (better, for 6 GB RAM or more)',
    size: 'about 1.1 GB',
    url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
    file: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
  },
];

/** Phones with this much RAM or more get the 1.5B model by default. */
export const BIG_MODEL_RAM = 6 * 1024 ** 3;

/** The model to suggest for a phone with `totalMemory` bytes of RAM (null when the phone doesn't say). */
export function defaultModelId(totalMemory: number | null | undefined): string {
  // Android reports a little under the RAM on the box (6 GB shows as about 5.5 GB), so allow 10% slack.
  return totalMemory != null && totalMemory >= BIG_MODEL_RAM * 0.9 ? 'qwen2.5-1.5b' : 'qwen2.5-0.5b';
}

/** The chosen model, or the default for this phone's RAM when none is chosen yet. */
export const modelById = (id: string | null | undefined, totalMemory?: number | null): ModelInfo =>
  MODELS.find((m) => m.id === id) ?? MODELS.find((m) => m.id === defaultModelId(totalMemory)) ?? MODELS[0];

/**
 * Speech-to-text for recordings, run on the phone with whisper.rn (whisper.cpp). Whisper "base" is MIT-licensed,
 * downloads without an account and handles Malay, English and Chinese; Iban is not one of its languages, so Iban
 * speech comes out as the nearest Malay-like spelling for the translator to keep in [brackets].
 */
export const SPEECH_MODEL: ModelInfo = {
  id: 'whisper-base',
  label: 'Whisper base (speech to text)',
  size: 'about 150 MB',
  url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin',
  file: 'ggml-whisper-base.bin',
};
