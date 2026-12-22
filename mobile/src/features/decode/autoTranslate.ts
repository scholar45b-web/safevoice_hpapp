import { Directory, File, Paths } from 'expo-file-system';
import { notifyRecordingReady } from '@/features/reports-alert/reportsAlert';
import { useSyncExternalStore } from 'react';
import { blocksFromSegments, markedText, type TimedSegment } from './blocks';
import { getEngine, getModelId, type DecodeOutcome } from './decode';
import { modelById } from './models';
import { decodeOnDevice, modelDownloaded, onDeviceSupported } from './onDevice';
import { phoneMemory } from './phone';
import type { Decoded } from './prompt';
import { releaseSpeech, speechReady, transcribeFile } from './speech';

/**
 * After a recording is saved: speech to text, then the phone translator writes the overview. Runs one recording
 * at a time in the background. Results stay in a file on this phone (transcripts/<recording id>.json) and are
 * not synced, so the client's words never leave the phone this way.
 */
export interface RecordingText extends Partial<Decoded> {
  segments: TimedSegment[];
  model?: string;
  ms?: number;
}
export type AutoStatus = { step: 'queued' | 'transcribing' | 'translating' | 'failed'; progress?: number; error?: string };

const dir = () => new Directory(Paths.document, 'transcripts');
const fileFor = (id: string) => new File(dir(), `${id}.json`);

export function readRecordingText(id: string): RecordingText | null {
  const f = fileFor(id);
  if (!f.exists) return null;
  try {
    return JSON.parse(f.textSync()) as RecordingText;
  } catch {
    return null;
  }
}

async function save(id: string, data: RecordingText) {
  if (!dir().exists) dir().create({ intermediates: true, idempotent: true });
  await fileFor(id).write(JSON.stringify(data));
}

const statuses = new Map<string, AutoStatus>();
const listeners = new Set<() => void>();
let version = 0;
function setStatus(id: string, s: AutoStatus | null) {
  if (s) statuses.set(id, s);
  else statuses.delete(id);
  version++;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
/** Re-renders whenever any recording's step changes; `version` also tells a screen to re-read the files. */
export function useAutoTranslate(): { status: (id: string) => AutoStatus | null; version: number } {
  const v = useSyncExternalStore(subscribe, () => version);
  return { status: (id) => statuses.get(id) ?? null, version: v };
}

const queue: { id: string; uri: string }[] = [];
let running = false;

/** Returns false when this phone cannot turn speech into text yet (old build or model not downloaded). */
export function enqueueRecording(id: string, uri: string): boolean {
  if (!speechReady() || !uri.toLowerCase().endsWith('.wav')) return false;
  if (queue.some((q) => q.id === id) || statuses.get(id)?.step === 'transcribing' || statuses.get(id)?.step === 'translating') return true;
  queue.push({ id, uri });
  setStatus(id, { step: 'queued' });
  void run();
  return true;
}

async function run() {
  if (running) return;
  running = true;
  while (queue.length) {
    const { id, uri } = queue.shift()!;
    try {
      await processOne(id, uri);
      setStatus(id, null);
      void notifyRecordingReady();
    } catch (e) {
      setStatus(id, { step: 'failed', error: e instanceof Error ? e.message : 'Could not turn this recording into text.' });
    }
  }
  running = false;
}

async function processOne(id: string, uri: string) {
  setStatus(id, { step: 'transcribing', progress: 0 });
  const segments = await transcribeFile(uri, (p) => setStatus(id, { step: 'transcribing', progress: p }));
  // Free the speech model before the translator loads: both at once is too much for a 3-4 GB phone.
  await releaseSpeech();
  await save(id, { segments });

  const modelId = await getModelId();
  const canTranslate =
    segments.length > 0 && (await getEngine()) !== 'off' && onDeviceSupported() && modelDownloaded(modelById(modelId, phoneMemory()));
  if (!canTranslate) return;

  setStatus(id, { step: 'translating' });
  const started = Date.now();
  const r = await decodeOnDevice(markedText(blocksFromSegments(segments)), modelId);
  await save(id, { segments, ...r, ms: Date.now() - started });
}

/** Starts the text and translation for a new recording and says what will happen, for the "saved" toast. */
export function savedMessage(id: string, uri: string): string {
  return enqueueRecording(id, uri)
    ? 'Recording saved. Turning it into English on this phone; see Voice note records.'
    : speechReady()
      ? 'Recording saved on this phone'
      : 'Recording saved. To turn it into text, download Whisper small in Profile › Translator.';
}

/** A saved overview in the shape the Translate screen shows, or null when only the transcript was saved. */
export function savedOutcome(t: RecordingText | null): DecodeOutcome | null {
  if (!t?.statements?.length) return null;
  return {
    english: t.english ?? '',
    statements: t.statements,
    languages: t.languages ?? [],
    unclear: t.unclear ?? [],
    ...(t.warning ? { warning: t.warning } : {}),
    engine: 'device',
    model: t.model ?? 'phone model',
    ms: t.ms ?? 0,
  };
}
