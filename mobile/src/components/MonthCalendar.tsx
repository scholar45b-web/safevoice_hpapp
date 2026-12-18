import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fromDateKey, monthLabel, toDateKey, todayKey } from '@/lib/dates';
import { color, dayTone, font, fs, radius, space, type DayTone } from '@/theme/tokens';

interface Props {
  selected: string;
  onSelect: (key: string) => void;
  marked?: string[];
  onMonthChange?: (year: number, month: number) => void;
  /** Colour each day by how booked it is (the schedule screen). Without it, dots mark days with visits. */
  toneFor?: (key: string) => DayTone;
  /** Draw without the card around it. */
  bare?: boolean;
}

const WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/** Small month picker (wireframe p4). Dots mark days with visits. */
export function MonthCalendar({ selected, onSelect, marked = [], onMonthChange, toneFor, bare }: Props) {
  const start = fromDateKey(selected);
  const [year, setYear] = useState(start.getFullYear());
  const [month, setMonth] = useState(start.getMonth());
  const today = todayKey();

  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    const startDay = first.getDay();
    const days = new Date(year, month + 1, 0).getDate();
    const out: (string | null)[] = Array(startDay).fill(null);
    for (let d = 1; d <= days; d += 1) out.push(toDateKey(new Date(year, month, d)));
    while (out.length % 7) out.push(null);
    return out;
  }, [year, month]);

  const shift = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    onMonthChange?.(d.getFullYear(), d.getMonth());
  };

  return (
    <View style={bare ? styles.bare : styles.card}>
      <View style={styles.head}>
        <Pressable onPress={() => shift(-1)} style={styles.nav} accessibilityLabel="Previous month">
          <Text style={styles.navText}>‹</Text>
        </Pressable>
        <Text style={styles.month}>{monthLabel(year, month)}</Text>
        <Pressable onPress={() => shift(1)} style={styles.nav} accessibilityLabel="Next month">
          <Text style={styles.navText}>›</Text>
        </Pressable>
      </View>
      <View style={styles.row}>
        {WEEK.map((w) => (
          <Text key={w} style={styles.week}>
            {w}
          </Text>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={styles.row}>
          {cells.slice(r * 7, r * 7 + 7).map((key, i) => {
            if (!key) return <View key={`e${i}`} style={styles.cell} />;
            const isSel = key === selected;
            const isToday = key === today;
            const tone = toneFor ? dayTone[toneFor(key)] : null;
            if (tone)
              return (
                <Pressable
                  key={key}
                  onPress={() => onSelect(key)}
                  style={[styles.toneCell, { backgroundColor: tone.bg, borderColor: tone.border }, isSel && styles.toneSel]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSel }}
                  accessibilityLabel={`${key}, ${tone.label}`}
                >
                  <Text style={[styles.toneDay, { color: tone.fg }, isSel && { fontFamily: font.bold }]}>{Number(key.slice(8))}</Text>
                </Pressable>
              );
            return (
              <Pressable
                key={key}
                onPress={() => onSelect(key)}
                style={[styles.cell, isSel && styles.sel, !isSel && isToday && styles.today]}
                accessibilityRole="button"
                accessibilityState={{ selected: isSel }}
                accessibilityLabel={key}
              >
                <Text style={[styles.day, isSel && { color: color.textOnPrimary }]}>{Number(key.slice(8))}</Text>
                {marked.includes(key) && <View style={[styles.dot, isSel && { backgroundColor: color.textOnPrimary }]} />}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.md, padding: space.md, borderWidth: 1, borderColor: color.border, marginBottom: space.lg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.sm },
  nav: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navText: { fontSize: fs(24), color: color.text },
  month: { fontFamily: font.semibold, fontSize: fs(15), color: color.text },
  row: { flexDirection: 'row' },
  week: { flex: 1, textAlign: 'center', fontFamily: font.medium, fontSize: fs(11), color: color.textMuted, paddingVertical: 4 },
  cell: { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, margin: 1 },
  sel: { backgroundColor: color.text },
  today: { borderWidth: 1.5, borderColor: color.primary },
  day: { fontFamily: font.regular, fontSize: fs(14), color: color.text },
  bare: { marginBottom: space.md },
  toneCell: { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm + 2, borderWidth: 1.5, margin: 3 },
  toneSel: { borderWidth: 3, borderColor: color.text },
  toneDay: { fontFamily: font.medium, fontSize: fs(15) },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: color.primary, marginTop: 2 },
});

/** Free / Has bookings / Full, under the schedule calendar. */
export function DayToneLegend() {
  return (
    <View style={legend.row}>
      {(Object.keys(dayTone) as DayTone[]).map((k) => (
        <View key={k} style={legend.item}>
          <View style={[legend.swatch, { backgroundColor: dayTone[k].bg, borderColor: dayTone[k].border }]} />
          <Text style={legend.text}>{dayTone[k].label}</Text>
        </View>
      ))}
    </View>
  );
}

const legend = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.lg, marginBottom: space.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  swatch: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5 },
  text: { fontFamily: font.regular, fontSize: fs(14), color: color.text },
});
