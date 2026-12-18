import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, progress, radius, space, touch, type Progress } from '@/theme/tokens';

export interface JumpSection {
  key: string;
  title: string;
  status: Progress;
}

interface Props {
  sections: JumpSection[];
  onJump: (key: string) => void;
  /** Where the form is scrolled to, fed by the screen's scroll view. */
  scrollY: Animated.Value;
  contentH: number;
  viewH: number;
  /** Each section's top inside the form, filled by onLayout. */
  offsets: Record<string, number>;
  /** Scroll the form to this y without animation (dragging the handle). */
  onDrag: (y: number) => void;
}

const HANDLE_H = 64;
const HIDE_AFTER = 1500;
/** While scrolling, the section names show faintly (75% see-through) and only briefly. */
const LIST_PASSING = 0.5;
const LIST_HIDE_AFTER = 800;

/**
 * The vertical ‹ › handle that stands in for the scroll bar on long forms. It shows only while the form scrolls,
 * rides along the right edge, can be dragged to scroll, and shows the sections in red, yellow or green beside it.
 * Tapping it keeps the sections open until a section is picked or it is tapped again.
 */
export function SectionJump({ sections, onJump, scrollY, contentH, viewH, offsets, onDrag }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const listOpacity = useRef(new Animated.Value(0)).current;
  const listTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const yNow = useRef(0);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [shown, setShown] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [reader, setReader] = useState(false);
  const [current, setCurrent] = useState(sections[0]?.key);
  const state = useRef({ pinned, dragging: false, reader });
  state.current.pinned = pinned;
  state.current.reader = reader;

  const fade = (to: number) => Animated.timing(opacity, { toValue: to, duration: 180, useNativeDriver: true }).start();
  const fadeList = (to: number) => Animated.timing(listOpacity, { toValue: to, duration: 150, useNativeDriver: true }).start();
  const show = () => {
    clearTimeout(hideTimer.current);
    clearTimeout(listTimer.current);
    setShown(true);
    fade(1);
    const held = state.current.pinned || state.current.reader;
    fadeList(held ? 1 : LIST_PASSING);
    if (!held) listTimer.current = setTimeout(() => !state.current.pinned && !state.current.reader && fadeList(0), LIST_HIDE_AFTER);
    hideTimer.current = setTimeout(() => {
      if (state.current.pinned || state.current.dragging || state.current.reader) return;
      fade(0);
      setShown(false);
    }, HIDE_AFTER);
  };

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then((on) => on && (setReader(true), show()));
    const id = scrollY.addListener(({ value }) => {
      yNow.current = value;
      show();
      const mark = value + viewH * 0.3;
      const here = sections.filter((s) => (offsets[s.key] ?? 0) <= mark).pop() ?? sections[0];
      if (here) setCurrent((c) => (c === here.key ? c : here.key));
    });
    return () => {
      scrollY.removeListener(id);
      clearTimeout(hideTimer.current);
      clearTimeout(listTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollY, viewH, sections.map((s) => s.key).join()]);

  // A tap on the handle holds the names open at full strength; tapping again lets them fade.
  useEffect(() => {
    clearTimeout(listTimer.current);
    fadeList(pinned || reader ? 1 : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned, reader]);

  const maxScroll = Math.max(1, contentH - viewH);
  const track = Math.max(0, viewH - HANDLE_H - space.lg * 2);
  const top = scrollY.interpolate({ inputRange: [0, maxScroll], outputRange: [0, track], extrapolate: 'clamp' });

  const pan = useMemo(() => {
    let start = 0;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        start = yNow.current;
        state.current.dragging = true;
        show();
      },
      onPanResponderMove: (_, g) => onDrag(Math.min(maxScroll, Math.max(0, start + (g.dy * maxScroll) / Math.max(1, track)))),
      onPanResponderRelease: (_, g) => {
        state.current.dragging = false;
        if (Math.abs(g.dy) < 6) setPinned((p) => !p);
        show();
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxScroll, track, onDrag]);

  if (contentH <= viewH || sections.length === 0) return null;
  const left = sections.filter((s) => s.status !== 'done').length;
  const open = shown || pinned || reader;

  return (
    <View style={styles.fill} pointerEvents="box-none">
      <Animated.View style={[styles.list, { opacity: listOpacity }]} pointerEvents={pinned || reader ? 'box-none' : 'none'}>
        {sections.map((s, i) => (
          <Pressable
            key={s.key}
            onPress={() => {
              setPinned(false);
              onJump(s.key);
            }}
            style={[styles.row, { backgroundColor: progress[s.status].bg }, s.key === current && styles.rowNow]}
            accessibilityRole="button"
            accessibilityLabel={`Jump to ${s.title}, ${progress[s.status].label}`}
          >
            <View style={[styles.dot, { backgroundColor: progress[s.status].fg }]} />
            <Text style={[styles.rowTitle, s.key === current && styles.rowTitleNow]} numberOfLines={1}>
              {i + 1}. {s.title}
            </Text>
          </Pressable>
        ))}
      </Animated.View>
      <Animated.View
        {...pan.panHandlers}
        style={[styles.handle, { opacity, transform: [{ translateY: top }] }]}
        pointerEvents={open ? 'auto' : 'none'}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`Form sections, ${left} of ${sections.length} not finished. Drag to scroll, tap to keep the sections open`}
      >
        <Text style={styles.chevrons}>‹ ›</Text>
        {left > 0 && <View style={styles.count}><Text style={styles.countText}>{left}</Text></View>}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  handle: {
    position: 'absolute', right: space.xs, top: space.lg, width: touch.min, height: HANDLE_H, borderRadius: radius.pill,
    backgroundColor: color.text, alignItems: 'center', justifyContent: 'center', elevation: 4,
  },
  chevrons: { fontFamily: font.bold, fontSize: fs(20), color: color.textOnPrimary, transform: [{ rotate: '90deg' }] },
  count: { position: 'absolute', top: -6, left: -6, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: color.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  countText: { fontFamily: font.bold, fontSize: fs(11), color: color.textOnPrimary },
  list: { position: 'absolute', right: touch.min + space.md, top: space.lg, gap: space.xs, maxWidth: 220 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min, borderRadius: radius.md, paddingHorizontal: space.md, borderWidth: 1, borderColor: color.border },
  rowNow: { borderWidth: 2, borderColor: color.text },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rowTitle: { flexShrink: 1, fontFamily: font.medium, fontSize: fs(14), color: color.text },
  rowTitleNow: { fontFamily: font.bold },
});
