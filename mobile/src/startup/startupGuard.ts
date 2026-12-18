import * as SplashScreen from 'expo-splash-screen';
import { Alert } from 'react-native';

/**
 * Loaded before the app (see index.js). In a release build a startup error leaves the phone on the start
 * screen with no message, so this shows what went wrong instead, and gives up waiting after a while.
 */
type Handler = (error: unknown, isFatal?: boolean) => void;
const errorUtils = (globalThis as { ErrorUtils?: { getGlobalHandler(): Handler; setGlobalHandler(h: Handler): void } })
  .ErrorUtils;

let step = 'loading the app';
let started = false;
let alerted = false;

function tell(title: string, detail: string) {
  SplashScreen.hideAsync().catch(() => {});
  if (alerted) return;
  alerted = true;
  setTimeout(() => Alert.alert(title, detail.slice(0, 1500)), 300);
}

/** Names the startup step under way, so a timeout says where it stopped. */
export function startupStep(name: string) {
  step = name;
}

/** The first screen has drawn; stop the timeout. */
export function startupDone() {
  started = true;
}

if (errorUtils) {
  const previous = errorUtils.getGlobalHandler();
  errorUtils.setGlobalHandler((e, isFatal) => {
    const err = e instanceof Error ? e : new Error(String(e));
    if (!started || isFatal) {
      const where = (err.stack ?? '').split('\n').slice(1, 6).join('\n');
      tell('SafeVoice could not start', `While ${step}:\n${err.name}: ${err.message}\n\n${where}`);
      if (isFatal) return; // keep the app open so the message stays on screen
    }
    previous(e, isFatal);
  });
}

setTimeout(() => {
  if (!started) tell('SafeVoice is slow to start', `It stopped while ${step}. Please send a screenshot of this.`);
}, 15000);
