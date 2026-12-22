import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL = 'recording';
const ID = 'safevoice-recording';
export const RECORDING_NOTICE_TEXT = 'Recording is underway';

/**
 * A notice that stays in the notification shade while an interview records, so the caseworker can check it
 * with one swipe. It names no client. Low importance: it sits quietly in the shade and makes no sound.
 */
export async function showRecordingNotice(): Promise<void> {
  try {
    const current = await Notifications.getPermissionsAsync();
    const granted = current.granted || (current.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
    if (!granted) return;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Recording underway',
        importance: Notifications.AndroidImportance.LOW,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
      });
    }
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: { title: 'SafeVoice', body: `${RECORDING_NOTICE_TEXT} · tap to return`, sticky: true, autoDismiss: false },
      trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
    });
  } catch {
    // The recording goes on without the notice.
  }
}

export async function clearRecordingNotice(): Promise<void> {
  await Notifications.dismissNotificationAsync(ID).catch(() => {});
}
