import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useAppLock } from '@/auth/AppLock';
import { useAuth } from '@/auth/AuthContext';
import { AppHeader, Button, ConfirmDialog, FloatingNav, Heading, Helper, ListRow, NightModeSwitch, Screen, Title, useToast } from '@/components';
import { TranslatorSettings } from '@/features/decode/TranslatorSettings';
import { ChangePasswordSheet } from '@/features/profile/ChangePasswordSheet';
import { getWorkFocus, workFocusLabel } from '@/features/onboarding/WorkFocusStep';
import { useQuery } from '@/lib/useQuery';
import { useSyncStatus } from '@/sync/useSyncStatus';
import { color, font, fs, space, touch } from '@/theme/tokens';

/** Wireframe p31: profile with app lock. Log out lives here, away from everyday buttons (Task 3 fix). */
export default function Profile() {
  const { staff, mode, signOut } = useAuth();
  const lock = useAppLock();
  const sync = useSyncStatus();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [pw, setPw] = useState(false);
  const { data: focus } = useQuery(getWorkFocus, []);

  const logoutMessage =
    mode === 'demo'
      ? 'Demo data on this phone will be cleared.'
      : sync.pending
        ? `${sync.pending} item(s) have not synced yet. They stay on this phone and sync after you sign in again.`
        : 'You will need your password to sign in again.';

  return (
    <Screen overlay={<FloatingNav />}>
      <AppHeader action="Back" />
      <Title>Profile</Title>
      <ListRow icon="👤" title={staff?.name ?? ''} subtitle={staff?.email ?? (mode === 'demo' ? 'Demo account' : undefined)} />
      <ListRow icon="🏷" title="Staff ID" right={staff?.staff_no ?? '—'} />
      <ListRow icon="📍" title="Area" right={staff?.area ?? '—'} />
      <ListRow icon="☎️" title="Phone" right={staff?.phone ?? '—'} />
      <ListRow icon="🧭" title="Main work" right={workFocusLabel(focus) ?? '—'} />

      <Heading>Display</Heading>
      <NightModeSwitch />

      <Heading>Security</Heading>
      <ListRow icon="⚙️" title="Change my password" subtitle="Needs signal" onPress={() => setPw(true)} />
      {staff?.role === 'ADMIN' && (
        <ListRow icon="👤" title="Reset a social worker's password" subtitle="Pick the person, then Reset password" onPress={() => router.push('/admin/staff')} />
      )}
      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.switchTitle}>App lock</Text>
          <Helper>Ask for fingerprint or phone PIN when SafeVoice opens or after 5 minutes away.</Helper>
        </View>
        <Switch
          value={lock.enabled}
          disabled={!lock.available}
          onValueChange={async (v) => {
            const ok = await lock.setEnabled(v);
            if (ok) toast(v ? 'App lock on' : 'App lock off');
          }}
          trackColor={{ true: color.primary, false: color.border }}
          accessibilityLabel="App lock"
        />
      </View>
      {!lock.available && <Helper>Set up a fingerprint or screen lock on this phone to use app lock.</Helper>}

      <TranslatorSettings />

      <View style={{ marginTop: space.xxl }}>
        <Button label="Log out" variant="danger" onPress={() => setConfirm(true)} />
      </View>

      <Heading>About</Heading>
      <ListRow icon="📖" title="Credits" subtitle="Who built SafeVoice and who helped" onPress={() => router.push('/credits')} />

      <ChangePasswordSheet visible={pw} onClose={() => setPw(false)} />
      <ConfirmDialog
        visible={confirm}
        title="Log out?"
        message={logoutMessage}
        confirmLabel="Log out"
        destructive
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          setConfirm(false);
          await signOut();
          router.replace('/login');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min },
  switchTitle: { fontFamily: font.medium, fontSize: fs(15), color: color.text },
});
