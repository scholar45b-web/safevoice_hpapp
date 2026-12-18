import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Icon, splitIcon } from './Icon';
import { color, font, fs, radius } from '@/theme/tokens';

type Variant = 'primary' | 'secondary' | 'danger' | 'soft';

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  accessibilityHint?: string;
}

const palette: Record<Variant, { bg: string; fg: string; border: string }> = {
  primary: { bg: color.primary, fg: color.textOnPrimary, border: color.primary },
  secondary: { bg: color.surface, fg: color.primary, border: color.primary },
  danger: { bg: color.danger, fg: color.textOnPrimary, border: color.danger },
  soft: { bg: color.primaryTint, fg: color.primary, border: color.primaryTint },
};

/** Full-width action button. Primary actions sit at the bottom of the screen (thumb zone). */
export function Button({ label, onPress, variant = 'primary', disabled, loading, style, accessibilityHint }: Props) {
  const p = palette[variant];
  const { icon, text } = splitIcon(label);
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: p.bg, borderColor: p.border },
        pressed && variant === 'primary' && { backgroundColor: color.primaryPressed },
        pressed && variant !== 'primary' && { opacity: 0.8 },
        inactive && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <View style={styles.inner}>
          {icon && <Icon name={icon} size={20} tint={p.fg} />}
          <Text style={[styles.label, { color: p.fg }]}>{text}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { height: 52, borderRadius: radius.sm, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  label: { fontFamily: font.semibold, fontSize: fs(16) },
  disabled: { opacity: 0.45 },
  inner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
