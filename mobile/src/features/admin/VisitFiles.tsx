import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Heading, ListRow, MediaGrid } from '@/components';
import { visitMedia, visitRecordings } from '@/db/adminRepo';
import { formatDuration } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, space } from '@/theme/tokens';

/** The recording and photos from the visit a report is about, so the admin can check the report against them. */
export function VisitFiles({ visitId }: { visitId: string }) {
  const { data: recordings = [] } = useQuery(() => visitRecordings(visitId), [visitId]);
  const { data: media = [] } = useQuery(() => visitMedia(visitId), [visitId]);
  if (!recordings.length && !media.length) {
    return (
      <View style={styles.wrap}>
        <Heading>From this visit</Heading>
        <Text style={styles.none}>No recording or photos from this visit have reached this phone yet.</Text>
      </View>
    );
  }
  return (
    <View style={styles.wrap}>
      <Heading>From this visit</Heading>
      {recordings.map((r) => (
        <ListRow
          key={r.id}
          icon="🎙"
          title={`Recording · ${formatDuration(r.duration_s)}`}
          subtitle={r.has_audio ? (r.summary || r.transcript ? 'Play, with transcript and overview' : 'Play the recording') : 'Sound not uploaded yet'}
          onPress={() => router.push({ pathname: '/voice-notes', params: { recordingId: r.id } })}
        />
      ))}
      {media.length > 0 && <MediaGrid items={media} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: space.lg },
  none: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
});
