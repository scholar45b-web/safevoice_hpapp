import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';
import { Icon } from './Icon';

interface Props {
  /** Label for the back button, e.g. "Back to visit". Defaults to "Back". */
  action?: string;
  onAction?: () => void;
  showBack?: boolean;
  /** Hide the Home button (screens that are already home, or a step that must finish first). */
  noHome?: boolean;
}

export const goHome = () => (router.canDismiss() ? router.dismissTo('/dashboard') : router.replace('/dashboard'));

/**
 * Top of every inner screen: Back on the left, a filled Home button on the right that always returns to Today.
 * Phone test round 3: replaces the floating "⋯" button, which covered the forms and was hard to find.
 */
export function AppHeader({ action, onAction, noHome }: Props) {
  const back = onAction ?? (() => (router.canGoBack() ? router.back() : goHome()));
  const label = action && action !== 'Back' ? action : 'Back';
  return (
    <View style={styles.row}>
      <Pressable onPress={back} style={({ pressed }) => [styles.back, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={label}>
        <Text style={styles.chevron}>‹</Text>
        <Text style={styles.backText} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
      {!noHome && (
        <Pressable
          onPress={goHome}
          style={({ pressed }) => [styles.home, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Home"
          accessibilityHint="Goes back to Today"
        >
          <Icon name="🏠" size={20} tint={color.textOnPrimary} />
          <Text style={styles.homeText}>Home</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.lg, minHeight: touch.min, gap: space.md },
  back: {
    flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: touch.min, paddingLeft: space.sm, paddingRight: space.md,
    borderRadius: radius.pill, borderWidth: 1.5, borderColor: color.border, backgroundColor: color.surface, flexShrink: 1,
  },
  chevron: { fontFamily: font.bold, fontSize: fs(24), lineHeight: fs(26), color: color.primary, marginTop: -2 },
  backText: { fontFamily: font.semibold, fontSize: fs(15), color: color.primary, flexShrink: 1 },
  home: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min, paddingHorizontal: space.lg,
    borderRadius: radius.pill, backgroundColor: color.primary, elevation: 2,
  },
  homeText: { fontFamily: font.semibold, fontSize: fs(15), color: color.textOnPrimary },
  pressed: { opacity: 0.7 },
});
