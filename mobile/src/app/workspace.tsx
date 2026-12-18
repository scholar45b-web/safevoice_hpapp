import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { AppHeader, Avatar, Button, FloatingNav, Heading, ListRow, NightModeSwitch, Screen, Stat, Title } from '@/components';
import { dayCounts } from '@/db/repo';
import { todayKey } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { listFailed, retryFailed, syncNow } from '@/sync/engine';
import { useSyncStatus } from '@/sync/useSyncStatus';
import { color, font, fs, radius, space } from '@/theme/tokens';

function ago(iso: string | null): string {
  if (!iso) return 'Never';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
}

/** Wireframe p27: staff workspace. Today at a glance plus the sync state in plain words. */
export default function Workspace() {
  const { staff, mode } = useAuth();
  const sync = useSyncStatus();
  const { data: counts } = useQuery(() => dayCounts(todayKey(), staff?.id), [staff?.id, sync.pending]);
  const [failed, setFailed] = useState<{ table_name: string; record_id: string; last_error: string }[] | null>(null);

  const syncText =
    mode === 'demo'
      ? 'Demo mode: nothing leaves this phone.'
      : !sync.online
        ? 'Offline. Everything is saved on this phone.'
        : sync.syncing
          ? 'Syncing…'
          : sync.failed
            ? `${sync.failed} item(s) could not sync.`
            : sync.pending
              ? `${sync.pending} item(s) waiting to sync.`
              : 'Everything is synced.';

  return (
    <Screen overlay={<FloatingNav />}>
      <AppHeader action="Back" />
      <View style={styles.head}>
        <Avatar name={staff?.name ?? '?'} size={56} />
        <View style={{ flex: 1 }}>
          <Title>{staff?.name}</Title>
          <Text style={styles.meta}>{[staff?.staff_no, staff?.area, staff?.branch].filter(Boolean).join(' · ')}</Text>
        </View>
      </View>

      <View style={styles.stats}>
        <Stat value={counts?.visits ?? 0} label="Visits today" />
        <Stat value={counts?.followUps ?? 0} label="Follow-ups" />
        <Stat value={sync.pending} label="Waiting to sync" />
      </View>

      <Heading>Sync</Heading>
      <View style={[styles.syncBox, sync.failed ? styles.syncBad : null]}>
        <Text style={styles.syncText}>{syncText}</Text>
        {mode === 'server' && <Text style={styles.meta}>Last synced: {ago(sync.lastSyncedAt)}</Text>}
        {!!sync.error && <Text style={styles.err}>{sync.error}</Text>}
      </View>
      {mode === 'server' && (
        <View style={{ gap: space.sm, marginTop: space.md }}>
          <Button label="Sync now" onPress={() => void syncNow()} disabled={!sync.online || sync.syncing} />
          {sync.failed > 0 && (
            <>
              <Button label="Retry failed items" variant="secondary" onPress={() => void retryFailed()} />
              <Button label="Show what failed" variant="soft" onPress={async () => setFailed(await listFailed())} />
            </>
          )}
          {failed?.map((f) => <ListRow key={f.record_id} icon="⚠️" title={f.table_name.replace('_', ' ')} subtitle={f.last_error} />)}
        </View>
      )}

      <Heading>Display</Heading>
      <NightModeSwitch />

      {staff?.role === 'ADMIN' && (
        <>
          <Heading>Admin</Heading>
          <ListRow icon="📋" title="Visit reports" subtitle="Reports caseworkers have sent" onPress={() => router.push('/report/inbox')} />
          <ListRow icon="📅" title="Admin schedule" subtitle="Meetings, events and deliveries" onPress={() => router.push('/admin/schedule')} />
          <ListRow icon="📊" title="Funds and donations" subtitle="What came in, day by day" onPress={() => router.push('/admin/donations')} />
          <ListRow icon="🤝" title="Volunteers" subtitle="Who to call for deliveries and events" onPress={() => router.push('/admin/volunteers')} />
          <ListRow icon="👤" title="Social workers" subtitle="Accounts, sign-in email and password" onPress={() => router.push('/admin/staff')} />
          <ListRow icon="🔍" title="History check" subtitle="Find earlier records by IC or name" onPress={() => router.push('/admin/history')} />
        </>
      )}

      <Heading>Settings</Heading>
      <ListRow icon="⚙️" title="Profile and settings" subtitle="Your details, app lock, translator, credits" onPress={() => router.push('/profile')} />
      <ListRow icon="📖" title="Credits" subtitle="Who built SafeVoice and who helped" onPress={() => router.push('/credits')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: space.lg },
  meta: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  stats: { flexDirection: 'row', gap: space.md, backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg },
  syncBox: { backgroundColor: color.primaryTint, borderRadius: radius.sm, padding: space.lg, gap: 4 },
  syncBad: { backgroundColor: color.bannerBg },
  syncText: { fontFamily: font.semibold, fontSize: fs(15), color: color.text },
  err: { fontFamily: font.regular, fontSize: fs(12), color: color.danger },
});
