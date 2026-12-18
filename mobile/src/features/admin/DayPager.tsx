import { Pressable, StyleSheet, Text, View } from 'react-native';
import { dayShort, todayKey } from '@/lib/dates';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';
import { shiftDay } from './format';

/** ‹ Fri 18 Dec › : moves one day at a time. */
export function DayPager({ day, onChange }: { day: string; onChange: (d: string) => void }) {
  const isToday = day === todayKey();
  return (
    <View style={styles.row}>
      <Pressable onPress={() => onChange(shiftDay(day, -1))} style={styles.arrow} accessibilityRole="button" accessibilityLabel="Day before">
        <Text style={styles.arrowText}>‹</Text>
      </Pressable>
      <Pressable onPress={() => onChange(todayKey())} style={styles.mid} accessibilityRole="button" accessibilityLabel={`${dayShort(day)}. Tap for today`}>
        <Text style={styles.day}>{isToday ? `Today · ${dayShort(day)}` : dayShort(day)}</Text>
      </Pressable>
      <Pressable onPress={() => onChange(shiftDay(day, 1))} style={styles.arrow} accessibilityRole="button" accessibilityLabel="Next day">
        <Text style={styles.arrowText}>›</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: color.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: color.border, marginBottom: space.lg },
  arrow: { width: touch.min + 8, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontFamily: font.semibold, fontSize: fs(24), color: color.primary },
  mid: { flex: 1, minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
  day: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
});
