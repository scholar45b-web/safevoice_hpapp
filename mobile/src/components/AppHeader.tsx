import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, space, touch } from '@/theme/tokens';

interface Props {
  /** Right-side text action, e.g. "Back to visit". Defaults to going back. */
  action?: string;
  onAction?: () => void;
  /** Left-aligned back chevron like the "< BACK" wireframe. */
  showBack?: boolean;
}

export function AppHeader({ action, onAction, showBack }: Props) {
  const handle = onAction ?? (() => (router.canGoBack() ? router.back() : router.replace('/dashboard')));
  return (
    <View style={styles.row}>
      <Text style={styles.brand} accessibilityRole="header">
        SafeVoice
      </Text>
      {(action || showBack) && (
        <Pressable onPress={handle} hitSlop={8} style={styles.action} accessibilityRole="button" accessibilityLabel={action ?? 'Back'}>
          <Text style={styles.actionText}>{showBack && !action ? '‹ Back' : action}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.lg, minHeight: touch.min },
  brand: { color: color.primary, fontFamily: font.semibold, fontSize: fs(16) },
  action: { minHeight: touch.min, minWidth: touch.min, justifyContent: 'center', alignItems: 'flex-end', paddingLeft: space.md },
  actionText: { color: color.primary, fontFamily: font.semibold, fontSize: fs(14) },
});
