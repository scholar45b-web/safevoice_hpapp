import * as SecureStore from 'expo-secure-store';
import { addNetworkStateListener, getNetworkStateAsync, NetworkStateType } from 'expo-network';
import { useSyncExternalStore } from 'react';
import { getEngine, getModelId, setEngine, setModelId } from './decode';
import { modelById, SPEECH_MODEL, type ModelInfo } from './models';
import { downloadModel, modelDownloaded, onDeviceSupported } from './onDevice';
import { phoneMemory } from './phone';
import { speechSupported } from './speech';

/**
 * First-login setup: fetch the phone translator and the speech-to-text model once, over Wi-Fi, so recordings
 * can be turned into an English overview with no signal. One download runs at a time for the whole app, so the
 * caseworker can leave the setup screen and Profile › Translator shows the same progress.
 */
export type SetupStatus = 'idle' | 'waitingWifi' | 'downloading' | 'done' | 'failed';
export interface SetupState {
  status: SetupStatus;
  /** Label of the model downloading now. */
  current: string | null;
  /** 0 to 1 for the current model. */
  progress: number;
  error: string | null;
}

// Kept outside the local database, which is wiped when a different person logs in or the demo restarts.
const SHOWN_KEY = 'sv.modelSetupShown';
let state: SetupState = { status: 'idle', current: null, progress: 0, error: null };
const listeners = new Set<() => void>();
let abort: AbortController | null = null;

function set(patch: Partial<SetupState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
export const getSetupState = () => state;
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useModelSetup = () => useSyncExternalStore(subscribe, getSetupState);

/** Wi-Fi or a cable always; mobile data only when the caseworker says so. */
export function canDownloadOn(type: NetworkStateType | undefined, allowMobileData: boolean): boolean {
  if (type === NetworkStateType.WIFI || type === NetworkStateType.ETHERNET) return true;
  if (type === NetworkStateType.NONE) return false;
  return allowMobileData;
}

/** The models this build can run, translator first. */
export async function setupModels(): Promise<ModelInfo[]> {
  const out: ModelInfo[] = [];
  if (onDeviceSupported()) out.push(modelById(await getModelId(), phoneMemory()));
  if (speechSupported()) out.push(SPEECH_MODEL);
  return out;
}

/** True only on the first login on this phone, and only when something is left to download. */
export async function needsFirstLoginSetup(): Promise<boolean> {
  if ((await SecureStore.getItemAsync(SHOWN_KEY)) != null) return false;
  return (await setupModels()).some((m) => !modelDownloaded(m));
}
export const markSetupShown = () => SecureStore.setItemAsync(SHOWN_KEY, new Date().toISOString());

function waitForWifi(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const sub = addNetworkStateListener((s) => {
      if (canDownloadOn(s.type, false)) {
        sub.remove();
        resolve();
      }
    });
    signal.addEventListener('abort', () => {
      sub.remove();
      reject(new Error('cancelled'));
    });
  });
}

export async function startSetup(opts: { allowMobileData?: boolean } = {}): Promise<void> {
  if (state.status === 'downloading' || (state.status === 'waitingWifi' && !opts.allowMobileData)) return;
  abort?.abort();
  const ctrl = (abort = new AbortController());
  set({ error: null, progress: 0 });
  try {
    if (!(await getModelId())) await setModelId(modelById(null, phoneMemory()).id);
    for (const m of await setupModels()) {
      if (modelDownloaded(m)) continue;
      const net = await getNetworkStateAsync();
      if (!canDownloadOn(net.type, opts.allowMobileData ?? false)) {
        set({ status: 'waitingWifi', current: m.label });
        await waitForWifi(ctrl.signal);
      }
      set({ status: 'downloading', current: m.label, progress: 0 });
      await downloadModel(m, (p) => set({ progress: p }), ctrl.signal);
    }
    // The caseworker asked for recordings to be translated on the phone, so switch it on once it can run.
    if ((await getEngine()) === 'off' && onDeviceSupported()) await setEngine('device');
    set({ status: 'done', current: null, progress: 1 });
  } catch {
    if (abort !== ctrl) return; // replaced by a newer start, which owns the state now
    if (ctrl.signal.aborted) set({ status: 'idle', current: null, progress: 0 });
    else set({ status: 'failed', error: 'The download stopped. Check the Wi-Fi and try again.' });
  } finally {
    if (abort === ctrl) abort = null;
  }
}

export function cancelSetup(): void {
  abort?.abort();
}
