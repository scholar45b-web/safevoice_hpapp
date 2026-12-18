import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';
import type { Block } from './blocks';
import type { Statement } from './prompt';

/**
 * The translator's answer as one statement per line. Tapping › opens the original words around that point,
 * so the caseworker can check a doubtful line with the client before it goes into the report.
 */
export function OverviewList({ statements, blocks, onOpen }: { statements: Statement[]; blocks: Block[]; onOpen: (block: number) => void }) {
  return (
    <View style={styles.card}>
      <Text style={styles.k}>INTERVIEW OVERVIEW</Text>
      {statements.map((s, i) => {
        const b = blocks.find((x) => x.index === s.block);
        return (
          <Pressable
            key={i}
            onPress={() => onOpen(b ? b.index : 1)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed, i > 0 && styles.divider]}
            accessibilityRole="button"
            accessibilityLabel={`${s.text}. Open the original${b ? `, ${b.label}` : ''}`}
          >
            <View style={styles.main}>
              <Text style={styles.statement}>{s.text}</Text>
              {b && blocks.length > 1 && <Text style={styles.when}>{b.label}</Text>}
            </View>
            <Text style={styles.chev}>›</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Original words, one block per minute (or per paragraph), with the chosen block highlighted. */
export function TranscriptBlocks({ blocks, focus, onLayoutBlock }: { blocks: Block[]; focus: number; onLayoutBlock: (index: number, y: number) => void }) {
  return (
    <View>
      {blocks.map((b) => (
        <View
          key={b.index}
          onLayout={(e) => onLayoutBlock(b.index, e.nativeEvent.layout.y)}
          style={[styles.block, b.index === focus && styles.focus]}
          accessibilityLabel={`${b.label}${b.index === focus ? ', the part you opened' : ''}`}
        >
          <Text style={styles.time}>{b.label}</Text>
          <Text style={styles.original}>{b.text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, paddingHorizontal: space.lg, paddingTop: space.md },
  k: { fontFamily: font.semibold, fontSize: fs(11), letterSpacing: 2, color: color.primary, marginBottom: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: touch.min + 8, paddingVertical: space.sm, gap: space.sm },
  pressed: { backgroundColor: color.primaryTint },
  divider: { borderTopWidth: 1, borderTopColor: color.divider },
  main: { flex: 1 },
  statement: { fontFamily: font.regular, fontSize: fs(16), lineHeight: fs(22), color: color.text },
  when: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted, marginTop: 2 },
  chev: { fontFamily: font.semibold, fontSize: fs(24), color: color.primary, width: 24, textAlign: 'center' },
  block: { borderLeftWidth: 4, borderLeftColor: color.border, paddingLeft: space.md, paddingVertical: space.sm, marginBottom: space.md },
  focus: { borderLeftColor: color.primary, backgroundColor: color.primaryTint, borderRadius: radius.sm },
  time: { fontFamily: font.semibold, fontSize: fs(12), color: color.primary, marginBottom: space.xs },
  original: { fontFamily: font.regular, fontSize: fs(16), lineHeight: fs(24), color: color.text },
});
