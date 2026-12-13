import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { saveRow, setRecordingLocal } from '@/db/repo';
import { formatDuration } from '@/lib/dates';
import { color, font, radius, space } from '@/theme/tokens';
import { Button } from './Button';
import { RecordingIndicator } from './RecordingIndicator';

/**
 * Records audio for a visit. The file is moved out of the cache into app documents so Android cannot clear it
 * before it uploads, and a recordings row is saved in the same step so it shows as "waiting to upload".
 */
export function RecorderPanel({ visitId, onSaved }: { visitId: string; onSaved?: (id: string) => void }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 500);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(0);

  useEffect(() => {
    return () => {
      // Leaving the screen mid-recording must not lose it silently.
      if (recorder.isRecording) void stop();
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
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
  };

  const stop = async () => {
    const seconds = Math.round(state.durationMillis / 1000);
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false });
    const uri = recorder.uri;
    if (!uri) {
      setError('The recording could not be saved. Try again.');
      return;
    }
    const dir = new Directory(Paths.document, 'recordings');
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const id = await saveRow('recordings', { visit_id: visitId, duration_s: seconds });
    const dest = new File(dir, `${id}.m4a`);
    await new File(uri).move(dest);
    await setRecordingLocal(id, dest.uri);
    setSaved((n) => n + 1);
    onSaved?.(id);
  };

  return (
    <View style={styles.panel}>
      {state.isRecording ? <RecordingIndicator /> : <Text style={styles.idle}>{saved ? `${saved} saved on this phone` : 'Not recording'}</Text>}
      <Text style={styles.time}>{formatDuration(Math.round(state.durationMillis / 1000))}</Text>
      {state.isRecording ? <Button label="Stop and Save" variant="danger" onPress={stop} /> : <Button label="Start Recording" onPress={start} />}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm },
  idle: { fontFamily: font.medium, fontSize: 12, color: color.textMuted },
  time: { fontFamily: font.semibold, fontSize: 40, color: color.text, textAlign: 'center', marginVertical: space.sm },
  error: { fontFamily: font.medium, fontSize: 13, color: color.danger },
});
