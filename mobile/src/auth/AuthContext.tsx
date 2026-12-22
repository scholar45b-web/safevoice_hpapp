import * as SecureStore from 'expo-secure-store';
import { loadServerAddress } from '@/api/serverAddress';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setApiToken } from '@/api/client';
import { clearLocalData } from '@/db/database';
import { DEMO_ADMIN, DEMO_STAFF, seedDemoData } from '@/db/demoSeed';
import { setCurrentStaffId } from '@/db/repo';
import type { Staff } from '@/db/types';
import { startSync, stopSync } from '@/sync/engine';

type Mode = 'server' | 'demo';
type Status = 'loading' | 'signedOut' | 'signedIn';

interface AuthState {
  status: Status;
  staff: Staff | null;
  mode: Mode | null;
  sessionExpired: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  /** Sample data on this phone only; 'ADMIN' opens the office admin's side. */
  signInDemo: (role?: 'CASEWORKER' | 'ADMIN') => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);
const KEYS = { token: 'sv.token', staff: 'sv.staff', mode: 'sv.mode' };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [staff, setStaff] = useState<Staff | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  const enter = useCallback(async (s: Staff, m: Mode, token: string | null) => {
    setApiToken(token);
    setCurrentStaffId(s.id);
    setStaff(s);
    setMode(m);
    setStatus('signedIn');
    if (m === 'server') await startSync({ onAuthExpired: () => setSessionExpired(true) });
  }, []);

  // Restore the last session. Works offline: a stored token lets the caseworker keep working in the field.
  useEffect(() => {
    (async () => {
      const [token, staffJson, savedMode] = await Promise.all([
        SecureStore.getItemAsync(KEYS.token),
        SecureStore.getItemAsync(KEYS.staff),
        SecureStore.getItemAsync(KEYS.mode),
        loadServerAddress(),
      ]);
      if (staffJson && savedMode) {
        await enter(JSON.parse(staffJson) as Staff, savedMode as Mode, token);
      } else {
        setStatus('signedOut');
      }
    })();
  }, [enter]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const res = await api<{ token: string; staff: Staff }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const previous = await SecureStore.getItemAsync(KEYS.staff);
      const previousId = previous ? (JSON.parse(previous) as Staff).id : null;
      const previousMode = await SecureStore.getItemAsync(KEYS.mode);
      // A different person, or leaving demo mode: start from a clean local database.
      if (previousMode === 'demo' || (previousId && previousId !== res.staff.id)) await clearLocalData();
      await SecureStore.setItemAsync(KEYS.token, res.token);
      await SecureStore.setItemAsync(KEYS.staff, JSON.stringify(res.staff));
      await SecureStore.setItemAsync(KEYS.mode, 'server');
      setSessionExpired(false);
      await enter(res.staff, 'server', res.token);
    },
    [enter],
  );

  const signInDemo = useCallback(
    async (role: 'CASEWORKER' | 'ADMIN' = 'CASEWORKER') => {
      const who = role === 'ADMIN' ? DEMO_ADMIN : DEMO_STAFF;
      await clearLocalData();
      await seedDemoData();
      await SecureStore.setItemAsync(KEYS.staff, JSON.stringify(who));
      await SecureStore.setItemAsync(KEYS.mode, 'demo');
      await enter(who, 'demo', null);
    },
    [enter],
  );

  const signOut = useCallback(async () => {
    stopSync();
    if (mode === 'demo') await clearLocalData();
    // Keep local data (unsynced work survives); only forget the session.
    await SecureStore.deleteItemAsync(KEYS.token);
    await SecureStore.deleteItemAsync(KEYS.mode);
    setApiToken(null);
    setStatus('signedOut');
    setMode(null);
  }, [mode]);

  const value = useMemo(
    () => ({ status, staff, mode, sessionExpired, signIn, signInDemo, signOut }),
    [status, staff, mode, sessionExpired, signIn, signInDemo, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
