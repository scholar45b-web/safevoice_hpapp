import { Directory, File, Paths } from 'expo-file-system';
import { TurboModuleRegistry, type TurboModule } from 'react-native';
import type { LlamaContext } from 'llama.rn';
import { modelById, type ModelInfo } from './models';
import { phoneMemory } from './phone';
import { looksUntranslated, parseModelJson, RETRY_PROMPT, sentences, SYSTEM_PROMPT, type Decoded } from './prompt';

/**
 * On-device translation with llama.rn (llama.cpp). Needs a development or preview build: Expo Go does not
 * include the native module, so this reports "not available" there instead of crashing.
 */
export function onDeviceSupported(): boolean {
  return TurboModuleRegistry.get<TurboModule>('RNLlama') != null;
}

const modelsDir = () => new Directory(Paths.document, 'models');
export const modelFile = (m: ModelInfo) => new File(modelsDir(), m.file);
export const modelDownloaded = (m: ModelInfo): boolean => modelFile(m).exists;

/** Download once over Wi-Fi; after that it works with no signal. */
export async function downloadModel(m: ModelInfo, onProgress: (fraction: number) => void, signal?: AbortSignal): Promise<void> {
  const dir = modelsDir();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const partial = new File(dir, `${m.file}.part`);
  if (partial.exists) partial.delete();
  await File.downloadFileAsync(m.url, partial, {
    idempotent: true,
    signal,
    onProgress: ({ bytesWritten, totalBytes }) => totalBytes > 0 && onProgress(bytesWritten / totalBytes),
  });
  partial.move(modelFile(m));
}

export function deleteModel(m: ModelInfo): void {
  if (ctx?.modelId === m.id) void releaseModel();
  const f = modelFile(m);
  if (f.exists) f.delete();
}

let ctx: { modelId: string; context: LlamaContext } | null = null;

export async function releaseModel(): Promise<void> {
  const c = ctx;
  ctx = null;
  await c?.context.release();
}

async function load(m: ModelInfo): Promise<LlamaContext> {
  if (ctx?.modelId === m.id) return ctx.context;
  await releaseModel();
  // Loaded lazily so the module is only touched on builds that include it.
  const { initLlama } = await import('llama.rn');
  const context = await initLlama({ model: modelFile(m).uri, n_ctx: 4096, n_gpu_layers: 0, use_mlock: false });
  ctx = { modelId: m.id, context };
  return context;
}

const STOP = ['<|im_end|>', '<|endoftext|>', '</s>', '<end_of_turn>'];

/** One plain request to the phone's language model, for jobs other than the translator (e.g. visit reports). */
export async function completeOnDevice(system: string, user: string, modelId: string | null, maxTokens = 900): Promise<string> {
  if (!onDeviceSupported()) throw new Error('This build has no on-device engine.');
  const m = modelById(modelId, phoneMemory());
  if (!modelDownloaded(m)) throw new Error(`Download ${m.label} first (Profile › Translator).`);
  const context = await load(m);
  const res = await context.completion({
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    n_predict: maxTokens,
    temperature: 0.2,
    stop: STOP,
    response_format: { type: 'json_object' },
  });
  return res.text;
}

export async function decodeOnDevice(text: string, modelId: string | null): Promise<Decoded & { model: string }> {
  if (!onDeviceSupported()) throw new Error('This build has no on-device engine. Install the preview APK (not Expo Go).');
  const m = modelById(modelId, phoneMemory());
  if (!modelDownloaded(m)) throw new Error(`Download ${m.label} first (Profile › Translator).`);
  const context = await load(m);
  const res = await context.completion({
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: text },
    ],
    n_predict: 1000,
    temperature: 0.2,
    stop: STOP,
    response_format: { type: 'json_object' },
  });
  const first = parseModelJson(res.text);
  const plain = text.replace(/\[Block \d+\]/g, ' ');
  if (!looksUntranslated(plain, first.english)) return { ...first, model: m.label };

  // Small models sometimes copy the Malay back. Ask once more with a plain "translate this" and no JSON.
  const again = await context.completion({
    messages: [
      { role: 'system', content: RETRY_PROMPT },
      { role: 'user', content: plain.trim() },
    ],
    n_predict: 600,
    temperature: 0.1,
    stop: STOP,
  });
  const english = again.text.trim();
  if (english && !looksUntranslated(plain, english)) {
    return { ...first, english, statements: sentences(english), model: m.label };
  }
  return {
    ...first,
    model: m.label,
    warning: 'The phone translator could not turn this into English. Check it against the transcript, or use the office translator.',
  };
}
