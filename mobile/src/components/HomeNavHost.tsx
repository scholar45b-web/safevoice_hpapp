import { usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { HomeNav } from './HomeNav';

/** Screens that show the bottom bar, and which tab each one lights up. */
const TABS: Record<string, 'today' | 'schedule'> = {
  '/dashboard': 'today',
  '/schedule': 'schedule',
  '/admin/schedule': 'schedule',
};

/**
 * The bottom bar lives here, once, above every screen, so it stays still while Today and Schedule slide in and out under it.
 * Screens no longer draw their own copy.
 */
export function HomeNavHost() {
  const active = TABS[usePathname()];
  if (!active) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <HomeNav active={active} />
    </View>
  );
}
