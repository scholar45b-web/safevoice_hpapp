import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import { color, font, fs, radius } from '@/theme/tokens';

interface Props {
  label: string;
  onPress: () => void;
  size?: 'large' | 'small';
  style?: ViewStyle;
}

/** Dashboard and tool tiles. Schedule is the large tile because it starts every field day. */
export function Tile({ label, onPress, size = 'small', style }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.base, size === 'large' ? styles.large : styles.small, pressed && styles.pressed, style]}
    >
      <Text style={[styles.text, size === 'large' && styles.largeText]}>{label.toUpperCase()}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: color.primary,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  large: { height: 140 },
  small: { flex: 1, aspectRatio: 1 },
  pressed: { backgroundColor: color.primaryPressed },
  text: { color: color.textOnPrimary, fontFamily: font.medium, fontSize: fs(13), textAlign: 'center', letterSpacing: 0.5 },
  largeText: { fontFamily: font.bold, fontSize: fs(28), letterSpacing: 0 },
});
