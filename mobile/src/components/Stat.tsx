import { StyleSheet, Text, View } from 'react-native';
import { color, font, fs } from '@/theme/tokens';

export function Stat({ value, label, light }: { value: number | string; label: string; light?: boolean }) {
  return (
    <View style={styles.wrap} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={[styles.value, light && { color: color.text }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  value: { fontFamily: font.semibold, fontSize: fs(28), color: color.text },
  label: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted, marginTop: 2 },
});
