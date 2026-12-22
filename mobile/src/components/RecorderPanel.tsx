import { StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { useVisitRecorder } from '@/features/recording/useVisitRecorder';
import { formatDuration } from '@/lib/dates';
import { color, font, fs, radius, space } from '@/theme/tokens';
import { Button } from './Button';
import { RecordingIndicator } from './RecordingIndicator';

/** Start and stop a visit recording on the page itself (used by the other interview tools and Record conversation). */
export function RecorderPanel({ visitId, onSaved }: { visitId: string; onSaved?: (id: string, uri: string) => void }) {
  const [saved, setSaved] = useState(0);
  const rec = useVisitRecorder(visitId, (id, uri) => {
    setSaved((n) => n + 1);
    onSaved?.(id, uri);
  });

  return (
    <View style={styles.panel}>
      {rec.recording ? <RecordingIndicator /> : <Text style={styles.idle}>{saved ? `${saved} saved on this phone` : 'Not recording'}</Text>}
      <Text style={styles.time}>{formatDuration(rec.seconds)}</Text>
      {rec.recording ? <Button label="Stop and Save" variant="danger" onPress={rec.stop} /> : <Button label="Start Recording" onPress={rec.start} />}
      {!!rec.error && <Text style={styles.error}>{rec.error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm },
  idle: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted },
  time: { fontFamily: font.semibold, fontSize: fs(40), color: color.text, textAlign: 'center', marginVertical: space.sm },
  error: { fontFamily: font.medium, fontSize: fs(13), color: color.danger },
});
