import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { telUrl } from '@/lib/tel';
import { color, font, touch } from '@/theme/tokens';

/**
 * Round phone button: opens the phone's dialer with the number typed in, where Android also shows the matching
 * contact from the caseworker's own phone book. Nothing is called until the caseworker presses call there.
 */
export function CallButton({ phone, name }: { phone: string | null | undefined; name: string }) {
  const url = telUrl(phone);
  return (
    <Pressable
      onPress={() => url && void Linking.openURL(url)}
      disabled={!url}
      hitSlop={8}
      style={({ pressed }) => [styles.btn, !url && styles.off, pressed && { opacity: 0.7 }]}
      accessibilityRole="button"
      accessibilityLabel={url ? `Call ${name}` : `No phone number for ${name}`}
    >
      <Text style={[styles.icon, !url && styles.iconOff]}>{url ? '📞' : '—'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: touch.min, height: touch.min, borderRadius: touch.min / 2, backgroundColor: color.primaryTint, alignItems: 'center', justifyContent: 'center' },
  off: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border },
  icon: { fontSize: 20 },
  iconOff: { fontFamily: font.semibold, color: color.textMuted },
});
