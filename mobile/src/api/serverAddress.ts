import * as SecureStore from 'expo-secure-store';
import { getApiBase, setApiBase } from './client';

const KEY = 'safevoice.serverUrl';
/** The phone on a USB cable reaches the laptop through `adb reverse tcp:4000 tcp:4000`, which the start file runs. */
export const USB_URL = 'http://localhost:4000';

/** "192.168.1.23" -> "http://192.168.1.23:4000"; keeps a full address as typed. */
export function normalizeServer(input: string): string {
  let s = input.trim().replace(/\/+$/, '');
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = `http://${s}`;
  const host = s.replace(/^https?:\/\//i, '');
  if (!/:\d+(\/|$)/.test(host) && s.startsWith('http://')) s = `${s}:4000`;
  return s;
}

/** Read the saved address at start-up, before the sign-in screen draws. */
export async function loadServerAddress(): Promise<void> {
  const saved = await SecureStore.getItemAsync(KEY).catch(() => null);
  if (saved) setApiBase(saved);
}

export async function saveServerAddress(url: string): Promise<void> {
  await SecureStore.setItemAsync(KEY, url);
  setApiBase(url);
}

export const currentServer = () => getApiBase();

/** True when the server's /health answers within 5 seconds. */
export async function testServer(url: string): Promise<boolean> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 5000);
  try {
    const res = await fetch(`${url}/health`, { signal: c.signal });
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean };
    return res.ok && body.ok === true;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}
