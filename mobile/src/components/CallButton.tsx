import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { showCallNotesPrompt } from '@/features/calls/callNotes';
import { telUrl } from '@/lib/tel';
import { color, font, fs, touch } from '@/theme/tokens';
import { Icon } from './Icon';

/**
 * Round phone button: opens the phone's dialer with the number typed in, where Android also shows the matching
 * contact from the caseworker's own phone book. Nothing is called until the caseworker presses call there.
 * With a clientId, it also shows "Tap me to take notes while calling", which opens that client's profile.
 */
export function CallButton({
  phone,
  name,
  clientId,
  onMissing,
  onCalled,
}: {
  phone: string | null | undefined;
  name: string;
  clientId?: string;
  /** With no number saved, the button still works: it opens where the number can be added. */
  onMissing?: () => void;
  /** After the dialer opens, for screens that note who was called (the admin's volunteer list). */
  onCalled?: () => void;
}) {
  const url = telUrl(phone);
  const call = () => {
    if (!url) return onMissing?.();
    void Linking.openURL(url).then(() => {
      if (clientId) void showCallNotesPrompt(clientId);
      onCalled?.();
    });
  };
  return (
    <Pressable
      onPress={call}
      disabled={!url && !onMissing}
      hitSlop={8}
      style={({ pressed }) => [styles.btn, !url && styles.off, pressed && { opacity: 0.7 }]}
      accessibilityRole="button"
      accessibilityLabel={url ? `Call ${name}` : `No phone number for ${name}${onMissing ? '. Opens the profile to add one' : ''}`}
    >
      {url ? <Icon name="📞" size={22} /> : <Text style={[styles.icon, styles.iconOff]}>—</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: touch.min, height: touch.min, borderRadius: touch.min / 2, backgroundColor: color.primaryTint, alignItems: 'center', justifyContent: 'center' },
  off: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border },
  icon: { fontSize: fs(20) },
  iconOff: { fontFamily: font.semibold, color: color.textMuted },
});
