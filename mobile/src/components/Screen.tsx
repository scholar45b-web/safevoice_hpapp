import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { color, space } from '@/theme/tokens';
import { OfflineBanner } from './OfflineBanner';

interface Props {
  children: ReactNode;
  /** Pinned under the content, in the thumb zone (primary actions). */
  footer?: ReactNode;
  scroll?: boolean;
  banner?: boolean;
  background?: string;
  contentStyle?: ViewStyle;
  /** Floating elements (FloatingNav) rendered above everything. */
  overlay?: ReactNode;
}

export function Screen({ children, footer, scroll = true, banner = true, background = color.bg, contentStyle, overlay }: Props) {
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill, contentStyle]}>{children}</View>
  );
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: background }]} edges={['top', 'left', 'right', 'bottom']}>
      {banner && <OfflineBanner />}
      <View style={styles.fill}>{body}</View>
      {footer && <View style={styles.footer}>{footer}</View>}
      {overlay}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: space.lg, paddingBottom: 96 },
  footer: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.lg,
    backgroundColor: color.footer,
    borderTopWidth: 1,
    borderTopColor: color.divider,
    gap: space.sm,
  },
});
