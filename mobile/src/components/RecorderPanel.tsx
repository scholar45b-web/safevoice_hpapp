import { AudioModule, setAudioModeAsync, useAudioStream } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { saveRow, setRecordingLocal } from '@/db/repo';
import { formatDuration } from '@/lib/dates';
import { color, font, fs, radius, space } from '@/theme/tokens';
import { Button } from './Button';
import { RecordingIndicator } from './RecordingIndicator';

/**
 * Records audio for a visit as 16 kHz mono WAV, the format the phone's speech-to-text reads (about 2 MB a
 * minute). The file is moved out of the cache into app documents so Android cannot clear it before it uploads,
 * and a recordings row is saved in the same step so it shows as "waiting to upload".
 */
export function RecorderPanel({ visitId, onSaved }: { visitId: string; onSaved?: (id: string, uri: string) => void }) {
  const { stream } = useAudioStream({ sampleRate: 16000, channels: 1, encoding: 'int16' });
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(0);
  const active = useRef(false);

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const t = setInterval(() => setSeconds(Math.round((Date.now() - started) / 1000)), 500);
    return () => clearInterval(t);
  }, [recording]);

  useEffect(() => {
    return () => {
      // Leaving the screen mid-recording must not lose it silently.
      if (active.current) void stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = async () => {
    setError(null);
    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) {
      setError('Microphone permission is off. Turn it on in Android Settings › Apps › SafeVoice.');
      return;
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await stream.start();
      await stream.startFileRecordingAsync({ format: 'wav', directory: 'cache' });
      active.current = true;
      setSeconds(0);
      setRecording(true);
    } catch {
      stream.stop();
      setError('The microphone could not start. Close other apps that use it and try again.');
    }
  };

  const stop = async () => {
    if (!active.current) return;
    active.current = false;
    setRecording(false);
    try {
      const res = await stream.stopFileRecordingAsync();
      stream.stop();
      await setAudioModeAsync({ allowsRecording: false });
      const dir = new Directory(Paths.document, 'recordings');
      if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
      const id = await saveRow('recordings', { visit_id: visitId, duration_s: Math.round(res.duration) });
      const dest = new File(dir, `${id}.wav`);
      await new File(res.uri).move(dest);
      await setRecordingLocal(id, dest.uri);
      setSaved((n) => n + 1);
      onSaved?.(id, dest.uri);
    } catch {
      setError('The recording could not be saved. Try again.');
    }
  };

  return (
    <View style={styles.panel}>
      {recording ? <RecordingIndicator /> : <Text style={styles.idle}>{saved ? `${saved} saved on this phone` : 'Not recording'}</Text>}
      <Text style={styles.time}>{formatDuration(seconds)}</Text>
      {recording ? <Button label="Stop and Save" variant="danger" onPress={stop} /> : <Button label="Start Recording" onPress={start} />}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm },
  idle: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted },
  time: { fontFamily: font.semibold, fontSize: fs(40), color: color.text, textAlign: 'center', marginVertical: space.sm },
  error: { fontFamily: font.medium, fontSize: fs(13), color: color.danger },
});
