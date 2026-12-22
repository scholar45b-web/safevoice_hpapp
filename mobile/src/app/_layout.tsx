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
import { startupDone, startupStep } from '@/startup/startupGuard';
import { AppLockProvider } from '@/auth/AppLock';
import { AuthProvider } from '@/auth/AuthContext';
import { HomeNavHost } from '@/components/HomeNavHost';
import { ToastProvider } from '@/components/Toast';
import { useCallNoteTaps } from '@/features/calls/callNotes';
import { useSyncOnLocalChanges } from '@/sync/useSyncStatus';
import { color, scheme } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});
startupStep('loading fonts');

function SyncWiring() {
  useSyncOnLocalChanges();
  useCallNoteTaps();
  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, FjordOne_400Regular });
  // A font that fails to load falls back to the system font rather than holding the start screen.
  const loaded = fontsLoaded || fontError != null;
  useEffect(() => {
    if (!loaded) return;
    startupStep('drawing the first screen');
    SplashScreen.hideAsync().catch(() => {});
    startupDone();
  }, [loaded]);
  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppLockProvider>
          <ToastProvider>
            <SyncWiring />
            <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg }, animation: 'slide_from_right' }} />
            <HomeNavHost />
          </ToastProvider>
        </AppLockProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
