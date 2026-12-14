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
    label: 'Qwen2.5 1.5B (better, needs 4 GB RAM)',
    size: 'about 1.1 GB',
    url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
    file: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
  },
];

export const modelById = (id: string | null | undefined): ModelInfo => MODELS.find((m) => m.id === id) ?? MODELS[0];
