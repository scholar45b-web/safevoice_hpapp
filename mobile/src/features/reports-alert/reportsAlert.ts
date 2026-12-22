import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { countRecordingsSince, getSetting, setSetting } from '@/db/repo';
import { nowIso } from '@/lib/ids';
import { useQuery } from '@/lib/useQuery';

const SEEN = 'reports.seenAt';
const INTRO = 'nav.earIntroDone';
const CHANNEL = 'reports';

/** How many recordings are new since Reports was last opened. The first run starts the count at zero. */
export function useNewReports(): number {
  const { data = 0 } = useQuery(async () => {
    const seen = await getSetting(SEEN);
    if (!seen) {
      await setSetting(SEEN, nowIso());
      return 0;
    }
    return countRecordingsSince(seen);
  }, []);
  return data;
}

/** Opening Reports clears the badge. */
export const markReportsSeen = () => setSetting(SEEN, nowIso());

/** The ear button pulses until it has been tapped once, so a new worker finds the menu. */
export function useEarIntro(): { intro: boolean; done: () => void } {
  const { data, reload } = useQuery(async () => (await getSetting(INTRO)) !== '1', []);
  return {
    intro: !!data,
    done: () => {
      if (data) void setSetting(INTRO, '1').then(reload);
    },
  };
}

/**
 * A phone notification when a recording has been turned into text, so the worker knows it's ready in Reports
 * even if they've moved on. It names no client. Tapping it opens Reports.
 */
export async function notifyRecordingReady(): Promise<void> {
  try {
    const perm = await Notifications.getPermissionsAsync();
    const granted = perm.granted || (perm.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
    if (!granted) return;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Recordings ready',
        importance: Notifications.AndroidImportance.DEFAULT,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
      });
    }
    await Notifications.scheduleNotificationAsync({
      content: { title: 'SafeVoice', body: 'A recording is ready to read in Reports', data: { kind: 'recording-ready' }, autoDismiss: true },
      trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
    });
  } catch {
    // The badge in the app still shows it.
  }
}
