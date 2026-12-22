import { useRef, type ReactNode, type Ref } from 'react';
import type { ScrollViewInstance } from 'react-native';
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
  /** Floating elements rendered above everything (pop-ups, the recording consent sheet). */
  overlay?: ReactNode;
  /** Lets a screen scroll to a part of itself (the visit form's section jump). */
  scrollRef?: Ref<ScrollViewInstance>;
  /** Pinned above the scrolling content, full width (the Today and Schedule headers). */
  header?: ReactNode;
  /** Drawn over the scrolling area only, such as the visit form's section handle. */
  scrollOverlay?: ReactNode;
  /** How far the content is scrolled, on every frame while it moves. */
  onScroll?: (y: number) => void;
  /** Height of the content and of the visible scrolling area, whenever either changes. */
  onScrollSize?: (contentH: number, viewH: number) => void;
}

export function Screen(props: Props) {
  const { children, footer, scroll = true, banner = true, background = color.bg, contentStyle, overlay, scrollRef, header } = props;
  const { scrollOverlay, onScroll, onScrollSize } = props;
  const size = useRef({ contentH: 0, viewH: 0 });
  const report = (next: Partial<typeof size.current>) => {
    size.current = { ...size.current, ...next };
    onScrollSize?.(size.current.contentH, size.current.viewH);
  };
  const body = scroll ? (
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={onScroll ? (e) => onScroll(e.nativeEvent.contentOffset.y) : undefined}
      onContentSizeChange={onScrollSize ? (_, h) => report({ contentH: h }) : undefined}
      onLayout={onScrollSize ? (e) => report({ viewH: e.nativeEvent.layout.height }) : undefined}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill, contentStyle]}>{children}</View>
  );
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: background }]} edges={['top', 'left', 'right', 'bottom']}>
      {header}
      {banner && <OfflineBanner />}
      <View style={styles.fill}>
        {body}
        {scrollOverlay}
      </View>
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
