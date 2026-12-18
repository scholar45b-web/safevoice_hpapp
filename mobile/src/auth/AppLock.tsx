import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { color, font, fs, space } from '@/theme/tokens';
import { useAuth } from './AuthContext';

const LOCK_KEY = 'sv.lock';
const LOCK_AFTER_MS = 5 * 60 * 1000;

interface LockState {
  enabled: boolean;
  available: boolean;
  setEnabled: (v: boolean) => Promise<boolean>;
}
const LockContext = createContext<LockState>({ enabled: false, available: false, setEnabled: async () => false });
export const useAppLock = () => useContext(LockContext);

/** Locks client records behind fingerprint or the phone's PIN when the app opens or returns after 5 minutes. */
export function AppLockProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const [enabled, setEnabledState] = useState(false);
  const [available, setAvailable] = useState(false);
  const [locked, setLocked] = useState(false);
  const backgroundAt = useRef<number | null>(null);

  useEffect(() => {
    (async () => {
      const on = (await SecureStore.getItemAsync(LOCK_KEY)) === '1';
      const hasHw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setAvailable(hasHw && enrolled);
      setEnabledState(on);
      if (on) setLocked(true);
    })();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') backgroundAt.current = Date.now();
      if (state === 'active' && backgroundAt.current && enabled && Date.now() - backgroundAt.current > LOCK_AFTER_MS) setLocked(true);
    });
    return () => sub.remove();
  }, [enabled]);

  const unlock = useCallback(async () => {
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock SafeVoice' });
    if (res.success) setLocked(false);
  }, []);

  const setEnabled = useCallback(async (v: boolean) => {
    if (v) {
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Confirm to turn on app lock' });
      if (!res.success) return false;
    }
    await SecureStore.setItemAsync(LOCK_KEY, v ? '1' : '0');
    setEnabledState(v);
    return true;
  }, []);

  return (
    <LockContext.Provider value={{ enabled, available, setEnabled }}>
      {children}
      {locked && enabled && status === 'signedIn' && (
        <View style={styles.lock} accessibilityViewIsModal>
          <Text style={styles.brand}>SafeVoice</Text>
          <Text style={styles.text}>Client records are locked.</Text>
          <Button label="Unlock" onPress={unlock} style={{ alignSelf: 'stretch' }} />
        </View>
      )}
    </LockContext.Provider>
  );
}

const styles = StyleSheet.create({
  lock: { ...StyleSheet.absoluteFill, backgroundColor: color.bg, alignItems: 'center', justifyContent: 'center', padding: space.xxl, gap: space.lg },
  brand: { fontFamily: font.bold, fontSize: fs(28), color: color.primary },
  text: { fontFamily: font.regular, fontSize: fs(16), color: color.text },
});
