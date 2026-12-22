import { AudioModule, setAudioModeAsync, useAudioStream } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { saveRow, setRecordingLocal } from '@/db/repo';
import { levelOf, pushLevel } from './levels';
import { clearRecordingNotice, showRecordingNotice } from './recordingNotice';

/**
 * Records a visit as 16 kHz mono WAV, the format the phone's speech-to-text reads (about 2 MB a minute).
 * The file moves out of the cache into app documents so Android can't clear it before upload, and a recordings
 * row is saved in the same step so it shows as "waiting to upload". Leaving the screen stops and saves it.
 */
export function useVisitRecorder(
  visitId: string | null,
  onSaved?: (id: string, uri: string) => void,
  /** persist: keep the finished file somewhere else than a visit's recordings (the Tools inbox). */
  opts: { notice?: boolean; persist?: (tmpUri: string, durationS: number) => Promise<{ id: string; uri: string }> } = {},
) {
  const [levels, setLevels] = useState<number[]>([]);
  const { stream } = useAudioStream({
    sampleRate: 16000,
    channels: 1,
    encoding: 'int16',
    onBuffer: (b) => active.current && setLevels((l) => pushLevel(l, levelOf(b.data))),
  });
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const active = useRef(false);

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const t = setInterval(() => setSeconds(Math.round((Date.now() - started) / 1000)), 500);
    return () => clearInterval(t);
  }, [recording]);

  useEffect(
    () => () => {
      if (active.current) void stop();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const start = async (): Promise<boolean> => {
    setError(null);
    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) {
      setError('Microphone permission is off. Turn it on in Android Settings › Apps › SafeVoice.');
      return false;
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await stream.start();
      await stream.startFileRecordingAsync({ format: 'wav', directory: 'cache' });
      active.current = true;
      setSeconds(0);
      setLevels([]);
      setRecording(true);
      if (opts.notice) void showRecordingNotice();
      return true;
    } catch {
      stream.stop();
      setError('The microphone could not start. Close other apps that use it and try again.');
      return false;
    }
  };

  const stop = async () => {
    if (!active.current) return;
    active.current = false;
    setRecording(false);
    if (opts.notice) void clearRecordingNotice();
    try {
      const res = await stream.stopFileRecordingAsync();
      stream.stop();
      await setAudioModeAsync({ allowsRecording: false });
      if (opts.persist || !visitId) {
        const kept = await (opts.persist ?? (() => Promise.reject(new Error('no visit'))))(res.uri, Math.round(res.duration));
        onSaved?.(kept.id, kept.uri);
        return;
      }
      const dir = new Directory(Paths.document, 'recordings');
      if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
      const id = await saveRow('recordings', { visit_id: visitId, duration_s: Math.round(res.duration) });
      const dest = new File(dir, `${id}.wav`);
      await new File(res.uri).move(dest);
      await setRecordingLocal(id, dest.uri);
      onSaved?.(id, dest.uri);
    } catch {
      setError('The recording could not be saved. Try again.');
    }
  };

  return { recording, seconds, levels, error, start, stop };
}
