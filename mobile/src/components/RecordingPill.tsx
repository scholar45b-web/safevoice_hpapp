import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDuration } from '@/lib/dates';
import { color, font, fs, space } from '@/theme/tokens';

const BARS = 28;

/** The blue recording bar from the design reference: a stop button, live sound bars and the time recorded. */
export function RecordingPill({ seconds, levels, onStop }: { seconds: number; levels: number[]; onStop: () => void }) {
  const bars = [...Array(Math.max(0, BARS - levels.length)).fill(0), ...levels.slice(-BARS)];
  return (
    <View style={styles.pill} accessibilityLiveRegion="polite" accessibilityLabel={`Recording is underway, ${formatDuration(seconds)}`}>
      <Pressable onPress={onStop} style={styles.stop} accessibilityRole="button" accessibilityLabel="Stop and save the recording">
        <View style={styles.square} />
      </Pressable>
      <View style={styles.bars} importantForAccessibility="no-hide-descendants">
        {bars.map((l, i) => (
          <View key={i} style={[styles.bar, { height: 4 + l * 30 }]} />
        ))}
      </View>
      <Text style={styles.time}>{formatDuration(seconds)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.submit,
    borderRadius: 999,
    paddingVertical: space.sm,
    paddingLeft: space.sm,
    paddingRight: space.lg,
    gap: space.md,
    marginHorizontal: space.lg,
    marginBottom: space.sm,
    elevation: 4,
  },
  stop: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.submitPressed, alignItems: 'center', justifyContent: 'center' },
  square: { width: 16, height: 16, borderRadius: 3, backgroundColor: color.textOnPrimary },
  bars: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 36 },
  bar: { width: 3, borderRadius: 2, backgroundColor: color.textOnPrimary },
  time: { fontFamily: font.medium, fontSize: fs(14), color: color.textOnPrimary, minWidth: 44, textAlign: 'right' },
});
