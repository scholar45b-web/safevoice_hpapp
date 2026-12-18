import { TurboModuleRegistry, type TurboModule } from 'react-native';
import type { WhisperContext } from 'whisper.rn/index';
import type { TimedSegment } from './blocks';
import { SPEECH_MODEL } from './models';
import { modelDownloaded, modelFile } from './onDevice';

/**
 * Speech to text on the phone with whisper.rn. Like the translator it needs the preview APK: Expo Go has no
 * native module, so this reports "not available" there instead of crashing.
 */
export function speechSupported(): boolean {
  return TurboModuleRegistry.get<TurboModule>('RNWhisper') != null;
}

export const speechReady = (): boolean => speechSupported() && modelDownloaded(SPEECH_MODEL);

/** whisper.cpp gives segment times in hundredths of a second. */
export function segmentsFromWhisper(segments: { text: string; t0: number }[]): TimedSegment[] {
  return segments
    .map((s) => ({ start: Math.max(0, s.t0) / 100, text: s.text.trim() }))
    .filter((s) => s.text && !/^\[.*\]$/.test(s.text)); // drops "[BLANK_AUDIO]", "[Music]" and the like
}

let ctx: WhisperContext | null = null;

export async function releaseSpeech(): Promise<void> {
  const c = ctx;
  ctx = null;
  await c?.release();
}

/** Turns a WAV recording into timed text. Language is detected per 30 seconds, which suits mixed interviews. */
export async function transcribeFile(uri: string, onProgress?: (fraction: number) => void): Promise<TimedSegment[]> {
  if (!speechReady()) throw new Error(`Download ${SPEECH_MODEL.label} first (Profile › Translator).`);
  if (!uri.toLowerCase().endsWith('.wav')) throw new Error('Only recordings made with this version of the app can be turned into text.');
  const { initWhisper } = await import('whisper.rn/index');
  ctx ??= await initWhisper({ filePath: modelFile(SPEECH_MODEL).uri });
  const { promise } = ctx.transcribe(uri, { language: 'auto', onProgress: (p: number) => onProgress?.(p / 100) });
  const res = await promise;
  return segmentsFromWhisper(res.segments);
}
