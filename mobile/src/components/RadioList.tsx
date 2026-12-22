import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

export interface RadioOption {
  value: string;
  title: string;
  sub?: string;
}

/** A labelled list of big tap rows where exactly one is chosen (branches, rooms). */
export function RadioList({ label, options, value, onChange }: { label: string; options: readonly RadioOption[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.label}>{label}</Text>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[styles.row, on && styles.rowOn]}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={o.sub ? `${o.title}, ${o.sub}` : o.title}
          >
            <View style={[styles.dot, on && styles.dotOn]}>{on && <View style={styles.inner} />}</View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{o.title}</Text>
              {!!o.sub && <Text style={styles.place}>{o.sub}</Text>}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm, marginBottom: space.lg },
  label: { fontFamily: font.medium, fontSize: fs(14), color: color.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface },
  rowOn: { borderColor: color.primary, borderWidth: 2, backgroundColor: color.primaryTint },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: color.textMuted, alignItems: 'center', justifyContent: 'center' },
  dotOn: { borderColor: color.primary },
  inner: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.primary },
  name: { fontFamily: font.semibold, fontSize: fs(15), color: color.text },
  place: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
});
