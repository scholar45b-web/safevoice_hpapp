import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

interface Props {
  label: string;
  /** What is chosen now, shown in the closed row. */
  value: string;
  children: ReactNode;
  initiallyOpen?: boolean;
  /** Control it from outside, e.g. to close after a pick. */
  open?: boolean;
  onToggle?: (open: boolean) => void;
  /** A smaller row, for parts inside another expandable section. */
  nested?: boolean;
}

/** A row that shows the current choice and opens its options on tap, so long forms stay short. */
export function Expandable({ label, value, children, initiallyOpen = false, open: openProp, onToggle, nested }: Props) {
  const [own, setOwn] = useState(initiallyOpen);
  const open = openProp ?? own;
  const toggle = () => {
    setOwn(!open);
    onToggle?.(!open);
  };
  return (
    <View style={nested ? styles.nestedWrap : styles.wrap}>
      <Pressable
        onPress={toggle}
        style={[styles.row, nested && styles.nestedRow]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${label}, ${value}`}
      >
        <View style={styles.texts}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value} numberOfLines={1}>{value}</Text>
        </View>
        <Text style={styles.chev}>{open ? '⌃' : '⌄'}</Text>
      </Pressable>
      {open && <View style={styles.body}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, marginBottom: space.md },
  nestedWrap: { borderTopWidth: 1, borderTopColor: color.divider },
  row: { minHeight: touch.min + 8, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, gap: space.sm },
  nestedRow: { minHeight: touch.min, paddingHorizontal: space.md },
  texts: { flex: 1, paddingVertical: space.sm },
  label: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted },
  value: { fontFamily: font.semibold, fontSize: fs(15), color: color.text },
  chev: { fontFamily: font.bold, fontSize: fs(18), color: color.primary },
  body: { paddingHorizontal: space.md, paddingBottom: space.md },
});
