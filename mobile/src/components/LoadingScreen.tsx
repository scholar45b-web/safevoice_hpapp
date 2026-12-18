import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, ImageBackground, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand, font, fs, radius, space } from '@/theme/tokens';

const TILE = 120;
const RING_START = 150;

interface Props {
  /** 0 to 1: how much of the start-up work is done. */
  progress: number;
  message: string;
}

/** One ring that grows out from the ear and fades, over and over. */
function PulseRing({ delay }: { delay: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(t, { toValue: 1, duration: 2000, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, t]);
  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.75] });
  const opacity = t.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 0] });
  return <Animated.View pointerEvents="none" style={[styles.ring, { opacity, transform: [{ scale }] }]} />;
}

/** Shown while SafeVoice opens: the ear with rings pulsing out, and a bar that fills as records load. */
export function LoadingScreen({ progress, message }: Props) {
  const insets = useSafeAreaInsets();
  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fill, { toValue: Math.max(0, Math.min(1, progress)), duration: 350, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [progress, fill]);
  const width = fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <ImageBackground source={require('../../assets/brand/loading-bg.png')} resizeMode="stretch" style={styles.wrap}>
      <View style={styles.center}>
        <View style={styles.rings}>
          <PulseRing delay={0} />
          <PulseRing delay={1000} />
          <Image source={require('../../assets/brand/ear-heart.png')} style={styles.tile} accessibilityIgnoresInvertColors />
        </View>
        <Text style={styles.name} accessibilityRole="header">
          SafeVoice
        </Text>
        <Text style={styles.tagline}>Every voice, safely heard.</Text>
        <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
          <Animated.View style={[styles.fill, { width }]} />
        </View>
        <Text style={styles.message}>{message}</Text>
      </View>
      <Text style={[styles.footer, { marginBottom: insets.bottom + space.xxl }]}>FOR HOPE PLACE KUCHING</Text>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', width: '100%', paddingHorizontal: space.xl },
  rings: { width: RING_START * 1.75, height: RING_START * 1.75, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: RING_START, height: RING_START, borderRadius: RING_START / 2, borderWidth: 2, borderColor: brand.ring },
  tile: { width: TILE, height: TILE, borderRadius: radius.lg * 1.4 },
  name: { fontFamily: font.bold, fontSize: fs(32), color: brand.white, marginTop: space.sm },
  tagline: { fontFamily: font.story, fontSize: fs(17), color: brand.cream, marginTop: space.xs },
  track: { width: 180, height: 4, borderRadius: radius.pill, backgroundColor: brand.track, overflow: 'hidden', marginTop: space.xxl * 2 },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: brand.cream },
  message: { fontFamily: font.regular, fontSize: fs(13), color: brand.white, marginTop: space.md },
  footer: { fontFamily: font.semibold, fontSize: fs(11), letterSpacing: 2.5, color: brand.footer },
});
