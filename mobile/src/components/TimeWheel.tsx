import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { color, font, fs, radius, space } from '@/theme/tokens';

const ROW = 44;
const SHOWN = 5;
const pad2 = (n: number) => String(n).padStart(2, '0');

function Column({ count, value, onChange, label }: { count: number; value: number; onChange: (n: number) => void; label: string }) {
  const ref = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    // Open on the current value without an animation.
    const t = setTimeout(() => ref.current?.scrollTo({ y: value * ROW, animated: false }), 0);
    return () => clearTimeout(t);
  }, []);
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.max(0, Math.min(count - 1, Math.round(e.nativeEvent.contentOffset.y / ROW)));
    if (i !== value) onChange(i);
  };
  return (
    <View style={styles.col} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: pad2(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        const n = e.nativeEvent.actionName === 'increment' ? (value + 1) % count : (value - 1 + count) % count;
        onChange(n);
        ref.current?.scrollTo({ y: n * ROW, animated: true });
      }}
    >
      <ScrollView
        ref={ref}
        snapToInterval={ROW}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        onMomentumScrollEnd={settle}
        onScrollEndDrag={(e) => (e.nativeEvent.velocity?.y ? undefined : settle(e))}
        contentContainerStyle={{ paddingVertical: ROW * Math.floor(SHOWN / 2) }}
      >
        {Array.from({ length: count }, (_, i) => (
          <Text key={i} style={[styles.item, i === value && styles.itemOn]}>
            {pad2(i)}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

/** Hour and minute wheels, each scrolled one number at a time. The middle row is the chosen time. */
export function TimeWheel({ value, onChange }: { value: string; onChange: (hhmm: string) => void }) {
  const [h, m] = value.split(':').map(Number);
  return (
    <View style={styles.wrap}>
      <View style={styles.band} pointerEvents="none" />
      <Column count={24} value={h} label="Hour" onChange={(n) => onChange(`${pad2(n)}:${pad2(m)}`)} />
      <Text style={styles.colon}>:</Text>
      <Column count={60} value={m} label="Minute" onChange={(n) => onChange(`${pad2(h)}:${pad2(n)}`)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', height: ROW * SHOWN, gap: space.md },
  band: { position: 'absolute', left: space.xl, right: space.xl, top: ROW * 2, height: ROW, borderRadius: radius.sm, backgroundColor: color.primaryTint },
  col: { width: 72, height: ROW * SHOWN },
  item: { height: ROW, lineHeight: ROW, textAlign: 'center', fontFamily: font.regular, fontSize: fs(20), color: color.textMuted },
  itemOn: { fontFamily: font.bold, fontSize: fs(26), color: color.text },
  colon: { fontFamily: font.bold, fontSize: fs(26), color: color.text },
});
