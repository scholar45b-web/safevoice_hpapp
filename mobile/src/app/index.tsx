import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { LoadingScreen } from '@/components';
import { getDb } from '@/db/database';

/** Long enough to see the rings pulse once, short enough not to hold anyone up. */
const MIN_SHOW_MS = 1400;

/** Loading screen (design 6): opens the phone's database, restores the sign-in, then goes to login or the dashboard. */
export default function Loading() {
  const { status } = useAuth();
  const [records, setRecords] = useState<'opening' | 'reading' | 'ready'>('opening');
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setWaited(true), MIN_SHOW_MS);
    let live = true;
    (async () => {
      try {
        const db = await getDb();
        if (!live) return;
        setRecords('reading');
        await db.getFirstAsync('SELECT COUNT(*) AS n FROM clients');
      } catch {
        // A problem here shows on the screen that needs the records; the loading screen just moves on.
      }
      if (live) setRecords('ready');
    })();
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, []);

  const signInKnown = status !== 'loading';
  const progress = (records === 'opening' ? 0.15 : records === 'reading' ? 0.5 : 0.8) + (signInKnown ? 0.2 : 0);
  const message = records === 'ready' && signInKnown ? 'Ready' : records === 'opening' ? 'Opening SafeVoice...' : 'Loading your offline records...';

  if (waited && signInKnown && records === 'ready') return <Redirect href={status === 'signedIn' ? '/dashboard' : '/login'} />;
  return (
    <>
      <StatusBar style="light" />
      <LoadingScreen progress={progress} message={message} />
    </>
  );
}
