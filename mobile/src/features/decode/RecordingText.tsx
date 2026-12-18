import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components';
import type { RecordingWithVisit } from '@/db/types';
import { color, font, fs, space } from '@/theme/tokens';
import { enqueueRecording, readRecordingText, useAutoTranslate } from './autoTranslate';
import { speechReady } from './speech';

const STEP_LABEL = { queued: 'Waiting to turn into text…', transcribing: 'Turning speech into text', translating: 'Writing the English overview on this phone…' };

/** Under a recording in Voice notes: progress, then the overview lines and a way into the timed transcript. */
export function RecordingText({ rec }: { rec: RecordingWithVisit }) {
  const auto = useAutoTranslate();
  const status = auto.status(rec.id);
  const saved = readRecordingText(rec.id); // read again on each render; a finished step re-renders this
  const canRun = !!rec.local_uri && rec.local_uri.toLowerCase().endsWith('.wav') && speechReady();

  if (status && status.step !== 'failed') {
    const pct = status.step === 'transcribing' && status.progress ? ` ${Math.round(status.progress * 100)}%` : '';
    return <Text style={styles.wait}>{`${STEP_LABEL[status.step]}${pct}`}</Text>;
  }

  return (
    <View style={styles.box}>
      {status?.step === 'failed' && <Text style={styles.error}>{status.error}</Text>}
      {saved?.warning && <Text style={styles.error}>{saved.warning}</Text>}
      {saved?.statements?.length ? (
        <>
          {saved.statements.slice(0, 4).map((s, i) => (
            <Text key={i} style={styles.line}>{`• ${s.text}`}</Text>
          ))}
          {saved.statements.length > 4 && <Text style={styles.muted}>{`${saved.statements.length - 4} more lines`}</Text>}
          <Button
            label="Open overview and transcript"
            variant="soft"
            onPress={() => router.push({ pathname: '/decode', params: { recordingId: rec.id, visitId: rec.visit_id } })}
          />
        </>
      ) : saved ? (
        <>
          <Text style={styles.line}>{saved.segments.map((s) => s.text).join(' ') || 'No speech was found in this recording.'}</Text>
          {saved.segments.length > 0 && (
            <Button label="Translate this transcript" variant="soft" onPress={() => router.push({ pathname: '/decode', params: { recordingId: rec.id, visitId: rec.visit_id } })} />
          )}
        </>
      ) : (
        <Text style={styles.muted}>{rec.transcript ?? 'Not turned into text yet.'}</Text>
      )}
      {!saved && !!rec.local_uri && !speechReady() && (
        <Text style={styles.muted}>This phone can't turn speech into text yet. Download Whisper small in Profile › Translator, then it runs after each recording.</Text>
      )}
      {canRun && (!saved || status?.step === 'failed') && (
        <Button label="Turn into English now" variant="secondary" onPress={() => enqueueRecording(rec.id, rec.local_uri!)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.sm },
  line: { fontFamily: font.regular, fontSize: fs(14), color: color.text },
  muted: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  wait: { fontFamily: font.medium, fontSize: fs(13), color: color.primary },
  error: { fontFamily: font.medium, fontSize: fs(13), color: color.danger },
});
