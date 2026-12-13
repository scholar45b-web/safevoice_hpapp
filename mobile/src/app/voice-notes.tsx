import { useLocalSearchParams } from 'expo-router';
import { useAudioPlayer, useAudioPlayerStatus, type AudioSource } from 'expo-audio';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { apiConfigured, apiUrl, getApiToken } from '@/api/client';
import { AppHeader, Button, EmptyState, FloatingNav, Screen, Subtitle, TextField, Title } from '@/components';
import { listAllRecordings } from '@/db/repo';
import type { RecordingWithVisit } from '@/db/types';
import { formatDuration, shortDate } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { syncNow } from '@/sync/engine';
import { useSyncStatus } from '@/sync/useSyncStatus';
import { color, font, radius, space, touch } from '@/theme/tokens';

function sourceFor(r: RecordingWithVisit): AudioSource {
  if (r.local_uri) return { uri: r.local_uri };
  if (r.file_path && apiConfigured()) {
    const token = getApiToken();
    return { uri: apiUrl(`/uploads/recording/${r.id}`), headers: token ? { Authorization: `Bearer ${token}` } : undefined };
  }
  return null;
}

/** Wireframes p25-p26: every recording with a clear saved / waiting / synced / failed state (Task 3 fix). */
export default function VoiceNotes() {
  const { recordingId } = useLocalSearchParams<{ recordingId?: string }>();
  const { data = [] } = useQuery(listAllRecordings, []);
  const sync = useSyncStatus();
  const [q, setQ] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(recordingId ?? null);
  const shown = useMemo(() => data.filter((r) => r.client_name.toLowerCase().includes(q.toLowerCase())), [data, q]);
  const playing = data.find((r) => r.id === playingId) ?? null;

  return (
    <Screen
      overlay={<FloatingNav />}
      footer={sync.enabled ? <Button label={sync.syncing ? 'Syncing…' : `Sync now${sync.pending ? ` (${sync.pending} waiting)` : ''}`} onPress={() => void syncNow()} disabled={sync.syncing || !sync.online} /> : undefined}
    >
      <AppHeader action="Back" />
      <Title>Voice Notes</Title>
      <Subtitle>{data.length} recordings. Transcripts appear after the office processes them.</Subtitle>
      <TextField label="Search by client" value={q} onChangeText={setQ} />
      {playing && <Player key={playing.id} rec={playing} />}
      {shown.length === 0 && <EmptyState title="No recordings yet" hint="Record from a visit, after the client gives consent." />}
      {shown.map((r) => {
        const state = r.uploaded || (!r.local_uri && r.file_path) ? 'Synced' : r.local_uri ? 'Saved on phone · waiting to upload' : 'Not on this phone';
        return (
          <Pressable
            key={r.id}
            onPress={() => setPlayingId(r.id)}
            style={[styles.row, r.id === playingId && styles.rowOn]}
            accessibilityRole="button"
            accessibilityLabel={`Recording for ${r.client_name}, ${shortDate(r.visit_date)}, ${state}`}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{r.client_name}</Text>
              <Text style={styles.meta}>{shortDate(r.visit_date)} · {formatDuration(r.duration_s)}</Text>
              <Text style={[styles.state, state === 'Synced' ? styles.ok : styles.wait]}>{state}</Text>
            </View>
            <Text style={styles.play}>▶</Text>
          </Pressable>
        );
      })}
    </Screen>
  );
}

function Player({ rec }: { rec: RecordingWithVisit }) {
  const source = sourceFor(rec);
  const player = useAudioPlayer(source);
  const status = useAudioPlayerStatus(player);
  if (!source) return <EmptyState title="This recording is on another phone" hint="It can be played once it has synced." />;
  return (
    <View style={styles.player}>
      <Text style={styles.name}>{rec.client_name}</Text>
      <Text style={styles.meta}>
        {formatDuration(Math.round(status.currentTime))} / {formatDuration(rec.duration_s)}
      </Text>
      <Button label={status.playing ? 'Pause' : 'Play'} onPress={() => (status.playing ? player.pause() : player.play())} />
      <Text style={styles.transcriptLabel}>Transcript</Text>
      <Text style={styles.transcript}>{rec.transcript ?? 'Not transcribed yet.'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: touch.min + 16, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: color.divider },
  rowOn: { backgroundColor: color.primaryTint },
  name: { fontFamily: font.semibold, fontSize: 16, color: color.text },
  meta: { fontFamily: font.regular, fontSize: 13, color: color.textMuted, marginTop: 2 },
  state: { fontFamily: font.medium, fontSize: 12, marginTop: 2 },
  ok: { color: color.primary },
  wait: { color: color.bannerText },
  play: { fontSize: 20, color: color.primary, paddingHorizontal: space.md },
  player: { backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm, marginBottom: space.lg },
  transcriptLabel: { fontFamily: font.medium, fontSize: 12, color: color.textMuted, marginTop: space.sm },
  transcript: { fontFamily: font.regular, fontSize: 14, color: color.text },
});
