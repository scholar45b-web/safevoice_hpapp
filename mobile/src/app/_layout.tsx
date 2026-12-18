// Per-weight imports so only the four Inter weights we use are bundled.
import { FjordOne_400Regular } from '@expo-google-fonts/fjord-one/400Regular';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppLockProvider } from '@/auth/AppLock';
import { AuthProvider } from '@/auth/AuthContext';
import { ToastProvider } from '@/components/Toast';
import { useCallNoteTaps } from '@/features/calls/callNotes';
import { useSyncOnLocalChanges } from '@/sync/useSyncStatus';
import { color } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

function SyncWiring() {
  useSyncOnLocalChanges();
  useCallNoteTaps();
  return null;
}

export default function RootLayout() {
  const [loaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, FjordOne_400Regular });
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);
  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppLockProvider>
          <ToastProvider>
            <SyncWiring />
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg }, animation: 'slide_from_right' }} />
          </ToastProvider>
        </AppLockProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
