import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, radius, space } from '@/theme/tokens';

interface Props<T extends string> {
  options: readonly T[];
  value: T | T[] | null;
  onChange: (v: T) => void;
  labels?: Partial<Record<T, string>>;
}

export function ChipSelect<T extends string>({ options, value, onChange, labels }: Props<T>) {
  const isOn = (o: T) => (Array.isArray(value) ? value.includes(o) : value === o);
  return (
    <View style={styles.row}>
      {options.map((o) => (
        <Pressable
          key={o}
          onPress={() => onChange(o)}
          style={[styles.chip, isOn(o) && styles.on]}
          accessibilityRole="button"
          accessibilityState={{ selected: isOn(o) }}
        >
          <Text style={[styles.text, isOn(o) && styles.onText]}>{labels?.[o] ?? o}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg },
  chip: { minHeight: 40, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, justifyContent: 'center' },
  on: { backgroundColor: color.primary, borderColor: color.primary },
  text: { fontFamily: font.medium, fontSize: fs(13), color: color.text },
  onText: { color: color.textOnPrimary },
});
