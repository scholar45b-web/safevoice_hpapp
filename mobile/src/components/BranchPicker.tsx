import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BRANCHES } from '@/lib/branches';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

/** Pick the working branch from Hope Place's own list, each with where it is. */
export function BranchPicker({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel="Working branch">
      <Text style={styles.label}>Working branch</Text>
      {BRANCHES.map((b) => {
        const on = value === b.name;
        return (
          <Pressable
            key={b.name}
            onPress={() => onChange(b.name)}
            style={[styles.row, on && styles.rowOn]}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${b.name}, ${b.place}`}
          >
            <View style={[styles.dot, on && styles.dotOn]}>{on && <View style={styles.inner} />}</View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{b.name}</Text>
              <Text style={styles.place}>{b.place}</Text>
            </View>
          </Pressable>
        );
      })}
      {!!value && !BRANCHES.some((b) => b.name === value) && <Text style={styles.old}>{`Saved before as “${value}”. Pick one of the branches above.`}</Text>}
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
  old: { fontFamily: font.regular, fontSize: fs(13), color: color.danger },
});
