import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { longDate } from '@/lib/dates';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';
import { MonthCalendar } from './MonthCalendar';

/** A date box that unfolds a month calendar right under it; tapping a day picks it and folds it away. */
export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (key: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={() => setOpen((o) => !o)} style={[styles.box, open && styles.boxOn]} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${label}, ${longDate(value)}`}>
        <Text style={styles.value}>{longDate(value)}</Text>
        <Text style={styles.icon}>{open ? '▴' : '📅'}</Text>
      </Pressable>
      {open && (
        <View style={styles.cal}>
          <MonthCalendar selected={value} onSelect={(k) => (onChange(k), setOpen(false))} bare />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.lg },
  label: { fontFamily: font.medium, fontSize: fs(13), color: color.text, marginBottom: 6 },
  box: { minHeight: touch.min + 4, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center' },
  boxOn: { borderColor: color.primary, borderWidth: 2 },
  value: { flex: 1, fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  icon: { fontSize: fs(16), color: color.primary },
  cal: { marginTop: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, padding: space.sm },
});
