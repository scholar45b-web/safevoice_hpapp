import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { color, font, fs, radius, space } from '@/theme/tokens';
import { ConfirmDialog } from './ConfirmDialog';

/**
 * The "⋯" button from the wireframes: opens Back, Home and Exit.
 * Task 3 fix for testers going in circles: it is on every sub-screen, always in the same place.
 */
export function FloatingNav({ onBack }: { onBack?: () => void }) {
  const [open, setOpen] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;
  const { signOut } = useAuth();

  const toggle = (next: boolean) => {
    setOpen(next);
    Animated.spring(anim, { toValue: next ? 1 : 0, useNativeDriver: true, friction: 7 }).start();
  };
  const pill = (i: number) => ({
    opacity: anim,
    transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20 * (i + 1), 0] }) }],
  });

  const back = () => {
    toggle(false);
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace('/dashboard');
  };

  return (
    <>
      {open && <Pressable style={StyleSheet.absoluteFill} onPress={() => toggle(false)} accessibilityLabel="Close menu" />}
      <View style={styles.wrap} pointerEvents="box-none">
        {open && (
          <View style={styles.pills}>
            <Animated.View style={pill(2)}>
              <Pill label="‹  Back" bg={color.info} onPress={back} />
            </Animated.View>
            <Animated.View style={pill(1)}>
              <Pill
                label="⌂  Home"
                bg={color.warning}
                onPress={() => {
                  toggle(false);
                  router.dismissTo('/dashboard');
                }}
              />
            </Animated.View>
            <Animated.View style={pill(0)}>
              <Pill
                label="⇥  Exit"
                bg={color.danger}
                fg={color.textOnPrimary}
                onPress={() => {
                  toggle(false);
                  setConfirmExit(true);
                }}
              />
            </Animated.View>
          </View>
        )}
        <Pressable
          onPress={() => toggle(!open)}
          style={[styles.fab, open && { backgroundColor: color.danger }]}
          accessibilityRole="button"
          accessibilityLabel={open ? 'Close navigation menu' : 'Open navigation menu: back, home, exit'}
        >
          <Text style={styles.fabText}>{open ? '✕' : '⋯'}</Text>
        </Pressable>
      </View>
      <ConfirmDialog
        visible={confirmExit}
        title="Log out?"
        message="Are you sure you want to log out? Anything not yet synced stays saved on this phone."
        confirmLabel="Log out"
        onCancel={() => setConfirmExit(false)}
        onConfirm={async () => {
          setConfirmExit(false);
          await signOut();
          router.replace('/login');
        }}
      />
    </>
  );
}

function Pill({ label, bg, fg = color.text, onPress }: { label: string; bg: string; fg?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.pill, { backgroundColor: bg }]} accessibilityRole="button" accessibilityLabel={label.replace(/^\W+/, '')}>
      <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', right: space.lg, bottom: space.xl + 72, alignItems: 'flex-end' },
  pills: { gap: space.sm, marginBottom: space.md, alignItems: 'flex-end' },
  pill: { minHeight: 44, minWidth: 120, borderRadius: radius.pill, justifyContent: 'center', paddingHorizontal: space.lg },
  pillText: { fontFamily: font.semibold, fontSize: fs(15) },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: color.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: { color: color.textOnPrimary, fontSize: fs(24), fontFamily: font.bold, marginTop: -2 },
});
