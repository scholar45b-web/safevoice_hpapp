import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs } from '@/theme/tokens';

const EAR = require('../../assets/brand/ear-glyph.png');
export const EAR_SIZE = 80;

interface Props {
  open: boolean;
  onPress: () => void;
  /** Ripple rings around the button: on the first open, and while something new waits in Reports. */
  pulse: boolean;
  /** New recordings since Reports was last opened. */
  count: number;
  label: string;
}

/** The middle button of the bottom bar: the ear-heart from the app icon, which opens the helper menu. */
export function EarButton({ open, onPress, pulse, count, label }: Props) {
  const ring = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (cancelled || !pulse || open || still) return;
      loop = Animated.loop(
        Animated.parallel([
          Animated.timing(ring, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(breathe, { toValue: 1.08, duration: 350, useNativeDriver: true }),
            Animated.timing(breathe, { toValue: 1, duration: 350, useNativeDriver: true }),
            Animated.delay(700),
          ]),
        ]),
      );
      ring.setValue(0);
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
      ring.setValue(0);
      breathe.setValue(1);
    };
  }, [pulse, open, ring, breathe]);

  const badge = count > 9 ? '9+' : String(count);
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {pulse && !open && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            { opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }), transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }] },
          ]}
        />
      )}
      <Animated.View style={{ transform: [{ scale: breathe }] }}>
        <Pressable
          onPress={onPress}
          style={[styles.button, open && styles.open]}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={count && !open ? `${label}. ${count} new in Reports` : label}
        >
          {open ? <Text style={styles.close}>✕</Text> : <Image source={EAR} style={styles.ear} tintColor={color.textOnPrimary} accessibilityIgnoresInvertColors />}
        </Pressable>
      </Animated.View>
      {count > 0 && !open && (
        <View style={styles.badge} pointerEvents="none">
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
    </View>
  );
}

/** A small red count for a helper circle, like Reports in the open menu. */
export function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <View style={[styles.badge, styles.badgeSmall]} pointerEvents="none">
      <Text style={styles.badgeText}>{count > 9 ? '9+' : String(count)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: EAR_SIZE, height: EAR_SIZE, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: EAR_SIZE, height: EAR_SIZE, borderRadius: EAR_SIZE / 2, backgroundColor: color.primary },
  button: {
    width: EAR_SIZE, height: EAR_SIZE, borderRadius: EAR_SIZE / 2, backgroundColor: color.primary,
    alignItems: 'center', justifyContent: 'center', borderWidth: 6, borderColor: color.surface, elevation: 10,
  },
  open: { backgroundColor: color.text },
  ear: { width: 44, height: 44 },
  close: { fontSize: fs(30), color: color.textOnPrimary, fontFamily: font.bold },
  badge: {
    position: 'absolute', top: 0, right: 0, minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 5,
    backgroundColor: color.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color.surface, elevation: 12,
  },
  badgeSmall: { top: -2, right: -2 },
  badgeText: { fontFamily: font.bold, fontSize: fs(12), color: color.textOnPrimary },
});
