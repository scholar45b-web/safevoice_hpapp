import { StyleSheet, Text, View } from 'react-native';
import { addMinutes, TimeField } from '@/components';
import { joinSlot, splitSlot } from '@/lib/slots';
import { color, font, fs, space } from '@/theme/tokens';

/** Any visit time, not just the six slots: Start and End each open hour and minute wheels. End starts an hour after Start. */
export function SlotWheels({ value, onChange }: { value: string; onChange: (slot: string) => void }) {
  const [start, end] = splitSlot(value);
  const endError = start && end && end <= start ? 'Ends before it starts' : null;
  return (
    <View style={styles.wrap}>
      <Text style={styles.or}>Or set an exact time</Text>
      <View style={styles.row}>
        <TimeField label="Start" value={start} onChange={(t) => onChange(joinSlot(t, t && (!end || end <= t) ? addMinutes(t, 60) : end))} />
        <TimeField label="End" value={end} onChange={(t) => onChange(joinSlot(start, t))} start={start ? addMinutes(start, 60) : undefined} error={endError} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: space.md },
  or: { fontFamily: font.medium, fontSize: fs(13), color: color.textMuted, marginBottom: space.sm },
  row: { flexDirection: 'row', gap: space.md },
});
