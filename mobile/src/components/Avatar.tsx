import { StyleSheet, Text, View } from 'react-native';
import { color, font } from '@/theme/tokens';

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]} accessibilityElementsHidden>
      <Text style={[styles.text, { fontSize: size * 0.36 }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { backgroundColor: color.avatarBg, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: font.semibold, color: color.textMuted },
});
