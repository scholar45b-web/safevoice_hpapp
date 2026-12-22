import { useLocalSearchParams } from 'expo-router';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioSource } from 'expo-audio';
import { File } from 'expo-file-system';
import { useEffect, useMemo, useState } from 'react';
import { markReportsSeen } from '@/features/reports-alert/reportsAlert';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { apiConfigured, apiUrl, getApiToken } from '@/api/client';
import { AppHeader, Button, EmptyState, FloatingNav, Screen, Subtitle, TextField, Title } from '@/components';
import { listAllRecordings } from '@/db/repo';
import { RecordingText } from '@/features/decode/RecordingText';
import type { RecordingWithVisit } from '@/db/types';
import { formatDuration, shortDate } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { syncNow } from '@/sync/engine';
import { useSyncStatus } from '@/sync/useSyncStatus';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

function sourceFor(r: RecordingWithVisit): AudioSource {
  if (r.local_uri) return { uri: r.local_uri };
  if (r.file_path && apiConfigured()) {
    const token = getApiToken();
    return { uri: apiUrl(`/uploads/recording/${r.id}`), headers: token ? { Authorization: `Bearer ${token}` } : undefined };
  }
  return null;
}

function stateFor(r: RecordingWithVisit): string {
  if (!r.local_uri && !r.file_path) return 'Demo entry · no sound file';
  if (r.uploaded || !r.local_uri) return 'Synced';
  return 'Saved on phone · waiting to upload';
}

/** The file can be gone if the app was reinstalled; say so rather than showing a dead Play button. */
function fileMissing(r: RecordingWithVisit): boolean {
  if (!r.local_uri) return false;
  try {
    return !new File(r.local_uri).exists;
  } catch {
    return false;
  }
}

/** Wireframes p25-p26: every recording with a clear saved / waiting / synced / failed state (Task 3 fix). */
export default function VoiceNotes() {
  useEffect(() => {
    void markReportsSeen();
  }, []);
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
      <Subtitle>{data.length} recordings. Once the translator is set up, each new recording turns into an English overview here.</Subtitle>
      <TextField label="Search by client" value={q} onChangeText={setQ} />
      {playing && <Player key={playing.id} rec={playing} />}
      {shown.length === 0 && <EmptyState title="No recordings yet" hint="Record from a visit, after the client gives consent." />}
      {shown.map((r) => {
        const state = stateFor(r);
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
  const missing = fileMissing(rec);
  const source = missing ? null : sourceFor(rec);
  const player = useAudioPlayer(source);
  const status = useAudioPlayerStatus(player);
  const [tried, setTried] = useState(0);
  const [stuck, setStuck] = useState(false);
  // If Play was pressed but nothing started, say so instead of leaving a silent button.
  useEffect(() => {
    if (!tried) return;
    const t = setTimeout(() => setStuck(!player.playing), 1500);
    return () => clearTimeout(t);
  }, [tried, player]);
  const toggle = async () => {
    if (status.playing) return player.pause();
    setStuck(false);
    // Recording leaves the phone in microphone mode; switch back to normal playback first.
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, interruptionMode: 'doNotMix' }).catch(() => undefined);
    // At the end the player stays at the last second; start again from the top.
    if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.25)) await player.seekTo(0);
    player.play();
    setTried((n) => n + 1);
  };
  const note = !source
    ? missing
      ? 'The sound file is no longer on this phone. It may have been removed when the app was reinstalled.'
      : !rec.file_path
        ? 'This is a demo entry with no sound file. Record a session to hear one.'
        : 'This recording is on another phone. It can be played once it has synced.'
    : null;
  return (
    <View style={styles.player}>
      <Text style={styles.name}>{rec.client_name}</Text>
      {note ? (
        <Text style={styles.meta}>{note}</Text>
      ) : (
        <>
          <Text style={styles.meta}>
            {status.isLoaded ? `${formatDuration(Math.round(status.currentTime))} / ${formatDuration(Math.round(status.duration) || rec.duration_s)}` : 'Loading the sound file…'}
          </Text>
          <Button label={status.playing ? 'Pause' : 'Play'} onPress={() => void toggle()} disabled={!status.isLoaded} />
          {stuck && !status.playing && (
            <Text style={styles.meta}>It didn't start. Turn up the media volume, and end any call or other app playing sound, then try again.</Text>
          )}
        </>
      )}
      <Text style={styles.transcriptLabel}>Transcript</Text>
      <RecordingText rec={rec} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: touch.min + 16, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: color.divider },
  rowOn: { backgroundColor: color.primaryTint },
  name: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  meta: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted, marginTop: 2 },
  state: { fontFamily: font.medium, fontSize: fs(12), marginTop: 2 },
  ok: { color: color.primary },
  wait: { color: color.bannerText },
  play: { fontSize: fs(20), color: color.primary, paddingHorizontal: space.md },
  player: { backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm, marginBottom: space.lg },
  transcriptLabel: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted, marginTop: space.sm },
});
