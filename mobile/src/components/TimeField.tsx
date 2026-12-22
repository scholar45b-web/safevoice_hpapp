import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { TimeWheel } from './TimeWheel';

const pad2 = (n: number) => String(n).padStart(2, '0');
export const nowHHMM = () => {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
/** hh:mm plus whole minutes, wrapping past midnight. */
export const addMinutes = (hhmm: string, mins: number) => {
  const [h, m] = hhmm.split(':').map(Number);
  const t = (((h * 60 + m + mins) % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(t / 60))}:${pad2(t % 60)}`;
};

interface Props {
  label: string;
  value: string;
  onChange: (hhmm: string) => void;
  /** Where the wheels open when no time is set yet (default: now). */
  start?: string;
  error?: string | null;
}

/** A time box that opens hour and minute wheels in a pop-up. Empty means "no time". */
export function TimeField({ label, value, onChange, start, error }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value || start || nowHHMM());
  const show = () => (setDraft(value || start || nowHHMM()), setOpen(true));
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={show} style={[styles.box, !!error && styles.errorBox]} accessibilityRole="button" accessibilityLabel={`${label}, ${value || 'not set'}`}>
        <Text style={[styles.value, !value && styles.empty]}>{value || 'Tap to set'}</Text>
        <Text style={styles.icon}>🕒</Text>
      </Pressable>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        <TimeWheel value={draft} onChange={setDraft} />
        <Button label="Done" onPress={() => (onChange(draft), setOpen(false))} />
        {!!value && <Button label="Clear time" variant="secondary" onPress={() => (onChange(''), setOpen(false))} />}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, marginBottom: space.lg },
  label: { fontFamily: font.medium, fontSize: fs(13), color: color.text, marginBottom: 6 },
  box: { minHeight: touch.min + 4, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center' },
  errorBox: { borderColor: color.danger },
  value: { flex: 1, fontFamily: font.semibold, fontSize: fs(17), color: color.text },
  empty: { fontFamily: font.regular, color: color.textMuted, fontSize: fs(15) },
  icon: { fontSize: fs(16) },
  error: { fontFamily: font.medium, fontSize: fs(12), color: color.danger, marginTop: 4 },
});
