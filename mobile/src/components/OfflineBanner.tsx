import { Pressable, StyleSheet, Text } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { useSyncStatus } from '@/sync/useSyncStatus';
import { syncNow } from '@/sync/engine';
import { color, font, fs, space } from '@/theme/tokens';

/** Always tells the caseworker where their data is. Task 2 DRM: visibility of system status. */
export function OfflineBanner() {
  const s = useSyncStatus();
  const { mode, sessionExpired } = useAuth();

  let message: string | null = null;
  if (mode === 'demo') message = 'DEMO MODE · Saved on this device only';
  else if (sessionExpired) message = 'Sign in again to sync · Your work is saved on this device';
  else if (!s.online) message = s.pending ? `OFFLINE · ${s.pending} saved on device, waiting to sync` : 'OFFLINE · Saved on device';
  else if (s.syncing) message = 'Syncing…';
  else if (s.failed) message = `${s.failed} change${s.failed > 1 ? 's' : ''} need attention · Tap to retry`;
  else if (s.pending) message = `${s.pending} waiting to sync · Tap to sync now`;
  if (!message) return null;

  return (
    <Pressable
      onPress={() => void syncNow()}
      accessibilityRole="button"
      accessibilityLabel={message}
      accessibilityLiveRegion="polite"
      style={styles.banner}
    >
      <Text style={styles.text}>{message}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: { backgroundColor: color.bannerBg, paddingHorizontal: space.lg, paddingVertical: 10, minHeight: 36 },
  text: { color: color.bannerText, fontFamily: font.medium, fontSize: fs(12) },
});
