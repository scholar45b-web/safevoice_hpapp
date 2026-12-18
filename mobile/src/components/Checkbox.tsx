import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      style={styles.row}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
    >
      <View style={[styles.box, checked && styles.checked]}>{checked && <Text style={styles.tick}>✓</Text>}</View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: touch.min, gap: space.md },
  box: { width: 24, height: 24, borderRadius: 4, borderWidth: 2, borderColor: color.primary, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: color.primary },
  tick: { color: color.textOnPrimary, fontFamily: font.bold, fontSize: fs(15), marginTop: -1 },
  label: { flex: 1, fontFamily: font.regular, fontSize: fs(14), color: color.text },
});
export const checkboxRadius = radius.sm;
