import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/AuthContext';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';

type Tab = 'today' | 'schedule';
const HELPERS = [
  { key: 'clients', label: 'Clients', icon: '👥', go: () => router.push('/clients'), hint: 'Client database' },
  {
    key: 'visit',
    label: 'House visit',
    icon: '🏠',
    go: () => router.push({ pathname: '/visits/pick', params: { next: 'photos' } }),
    hint: 'Photo and video consent, photos and interview forms',
  },
  { key: 'reports', label: 'Reports', icon: '📊', go: () => router.push('/voice-notes'), hint: 'Visit notes and voice transcripts' },
] as const;

/** The admin's helper hand: the databases under Hope Place, plus volunteers and donations. */
const ADMIN_HELPERS = [
  { key: 'clients', label: 'Clients', icon: '👥', go: () => router.push('/clients'), hint: 'Every client at Hope Place' },
  { key: 'staff', label: 'Social workers', icon: '👤', go: () => router.push('/admin/staff'), hint: 'Caseworker accounts, email and password' },
  { key: 'volunteers', label: 'Volunteers', icon: '🤝', go: () => router.push('/admin/volunteers'), hint: 'Volunteer list with call buttons' },
  { key: 'donations', label: 'Donations', icon: '📊', go: () => router.push('/admin/donations'), hint: 'Funds and donations by day' },
] as const;

/** Space a screen leaves at the bottom so its last card isn't hidden under this bar. */
export const HOME_NAV_SPACE = 150;

/**
 * Mockups 1 to 3: Today and Schedule at the bottom, with the helper hand in the middle.
 * The hand dims the screen and fans out Clients, House visit and Reports (Schedule is already on the bar); it turns into ✕ to close.
 */
export function HomeNav({ active }: { active: Tab }) {
  const { staff } = useAuth();
  const admin = staff?.role === 'ADMIN';
  // The bar sits at the very bottom of the screen, so it grows by the phone's own button bar instead of hiding under it.
  const { bottom } = useSafeAreaInsets();
  const helpers = admin ? ADMIN_HELPERS : HELPERS;
  const schedulePath = admin ? '/admin/schedule' : '/schedule';
  const [open, setOpen] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;

  const toggle = (next: boolean) => {
    setOpen(next);
    Animated.spring(anim, { toValue: next ? 1 : 0, useNativeDriver: true, friction: 7 }).start();
  };
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => (toggle(false), true));
    return () => sub.remove();
  }, [open]);

  const goTab = (tab: Tab) => {
    toggle(false);
    if (tab === active) return;
    if (tab === 'today') router.dismissTo('/dashboard');
    else router.push(schedulePath);
  };

  return (
    <>
      {open && <Pressable style={styles.dim} onPress={() => toggle(false)} accessibilityLabel="Close the helper menu" />}
      <View style={styles.wrap} pointerEvents="box-none">
        {open && (
          <View style={styles.fan} pointerEvents="box-none">
            {helpers.map((h, i) => (
              <Animated.View
                key={h.key}
                style={{ opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [40 + 10 * Math.abs(i - (helpers.length - 1) / 2), 0] }) }] }}
              >
                <Pressable
                  onPress={() => {
                    toggle(false);
                    h.go();
                  }}
                  style={styles.helper}
                  accessibilityRole="button"
                  accessibilityLabel={h.label}
                  accessibilityHint={h.hint}
                >
                  <View style={styles.helperCircle}>
                    <Icon name={h.icon as IconName} size={30} />
                  </View>
                  <Text style={styles.helperLabel}>{h.label}</Text>
                </Pressable>
              </Animated.View>
            ))}
          </View>
        )}
        <View style={[styles.bar, { paddingBottom: space.lg + bottom }]}>
          <TabButton label="Today" icon="☰" active={active === 'today'} onPress={() => goTab('today')} />
          <View style={styles.gap} />
          <TabButton label="Schedule" icon="📅" active={active === 'schedule'} onPress={() => goTab('schedule')} />
        </View>
        <View style={[styles.handRing, { bottom: space.lg + 30 + bottom }]} pointerEvents="box-none">
          <Pressable
            onPress={() => toggle(!open)}
            style={[styles.hand, open && styles.handOpen]}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={open ? 'Close the helper menu' : admin ? 'Helper: clients, social workers, volunteers and donations' : 'Helper: clients, house visit and reports'}
          >
            {open ? <Text style={styles.close}>✕</Text> : <Image source={EAR} style={styles.ear} tintColor={color.textOnPrimary} accessibilityIgnoresInvertColors />}
          </Pressable>
        </View>
      </View>
    </>
  );
}

function TabButton({ label, icon, active, onPress }: { label: string; icon: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tab, active && styles.tabActive]} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={label}>
      <Icon name={icon as IconName} size={22} tint={active ? color.textOnPrimary : color.primary} />
      <Text style={[styles.tabLabel, active && styles.onActive]}>{label.toUpperCase()}</Text>
    </Pressable>
  );
}

/** The ear-heart from the app icon, white on the button (phone test round 3). */
const EAR = require('../../assets/brand/ear-glyph.png');
const HAND = 80;
const styles = StyleSheet.create({
  dim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: color.overlayStrong },
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  fan: { flexDirection: 'row', justifyContent: 'space-evenly', marginBottom: space.xl + HAND / 2 },
  helper: { alignItems: 'center', gap: space.sm, width: 84 },
  helperCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  helperIcon: { fontSize: fs(30) },
  helperLabel: { fontFamily: font.semibold, fontSize: fs(15), color: color.onOverlay, textAlign: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.surface,
    borderTopLeftRadius: radius.lg + 8,
    borderTopRightRadius: radius.lg + 8,
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    paddingBottom: space.lg,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
  },
  gap: { flex: 1 },
  tab: { minWidth: 120, minHeight: 64, borderRadius: radius.md + 4, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg, gap: 2 },
  tabActive: { backgroundColor: color.primary },
  tabIcon: { fontSize: fs(22), color: color.primary },
  tabLabel: { fontFamily: font.semibold, fontSize: fs(13), letterSpacing: 1.5, color: color.primary },
  onActive: { color: color.textOnPrimary },
  handRing: { position: 'absolute', left: 0, right: 0, bottom: space.lg + 30, alignItems: 'center' },
  hand: { width: HAND, height: HAND, borderRadius: HAND / 2, backgroundColor: color.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 6, borderColor: color.surface, elevation: 10 },
  handOpen: { backgroundColor: color.text },
  handIcon: { fontSize: fs(34) },
  ear: { width: 44, height: 44 },
  close: { fontSize: fs(30), color: color.textOnPrimary, fontFamily: font.bold },
});
