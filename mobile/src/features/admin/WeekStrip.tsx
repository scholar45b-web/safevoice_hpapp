import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fromDateKey } from '@/lib/dates';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';
import { shiftDay } from './format';

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Seven days from `start`; a dot marks days that have something of the chosen kind. */
export function WeekStrip({ start, value, counts, onChange }: { start: string; value: string; counts: Record<string, number>; onChange: (d: string) => void }) {
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(start, i));
  return (
    <View style={styles.row}>
      {days.map((d) => {
        const on = d === value;
        const dt = fromDateKey(d);
        return (
          <Pressable key={d} onPress={() => onChange(d)} style={[styles.day, on && styles.on]} accessibilityRole="button" accessibilityState={{ selected: on }}>
            <Text style={[styles.name, on && styles.onText]}>{DAY[dt.getDay()]}</Text>
            <Text style={[styles.num, on && styles.onText]}>{dt.getDate()}</Text>
            <View style={[styles.dot, !counts[d] && styles.noDot, on && styles.dotOn]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.lg },
  day: { width: 44, minHeight: touch.min + 16, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: 2 },
  on: { backgroundColor: color.primary },
  name: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted },
  num: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  onText: { color: color.textOnPrimary },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.primary },
  noDot: { opacity: 0 },
  dotOn: { backgroundColor: color.textOnPrimary },
});
