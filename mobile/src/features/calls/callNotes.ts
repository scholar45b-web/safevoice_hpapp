import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

/** Android channel for the note-taking prompt. High importance so it drops down over the dialer. */
export const CALL_CHANNEL = 'call-notes';
export const CALL_NOTES_TEXT = 'Tap me to take notes while calling';

/** Where a tap on the prompt goes: the client's profile, or nowhere if the data isn't ours. */
export function routeForCallNote(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const { kind, clientId } = data as { kind?: unknown; clientId?: unknown };
  if (kind === 'recording-ready') return '/voice-notes';
  if (kind !== 'call-notes' || typeof clientId !== 'string' || !clientId) return null;
  return `/clients/${encodeURIComponent(clientId)}`;
}

let channelReady: Promise<void> | null = null;
function ensureChannel() {
  if (Platform.OS !== 'android') return Promise.resolve();
  channelReady ??= Notifications.setNotificationChannelAsync(CALL_CHANNEL, {
    name: 'Notes while calling',
    importance: Notifications.AndroidImportance.HIGH,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
  }).then(() => undefined);
  return channelReady;
}

/**
 * Shows the prompt just as the dialer opens. The text names no client, so nothing private shows on the
 * notification itself; the client id travels only in the notification's data. If the caseworker says
 * "Not now" to notifications, the call still goes ahead without the prompt.
 */
export async function showCallNotesPrompt(clientId: string): Promise<void> {
  try {
    const current = await Notifications.getPermissionsAsync();
    const granted = current.granted || (current.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
    if (!granted) return;
    await ensureChannel();
    await Notifications.scheduleNotificationAsync({
      identifier: `call-notes-${clientId}`,
      content: { title: 'SafeVoice', body: CALL_NOTES_TEXT, data: { kind: 'call-notes', clientId }, autoDismiss: true },
      trigger: Platform.OS === 'android' ? { channelId: CALL_CHANNEL } : null,
    });
  } catch {
    // A missing prompt must never stop the call itself.
  }
}

/** Mounted once in the root layout: a tap on the prompt opens the client's profile, also from a cold start. */
export function useCallNoteTaps() {
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!last || last.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const route = routeForCallNote(last.notification.request.content.data);
    if (!route) return;
    Notifications.clearLastNotificationResponse();
    void Notifications.dismissNotificationAsync(last.notification.request.identifier).catch(() => {});
    router.push(route as never);
  }, [last]);
}
