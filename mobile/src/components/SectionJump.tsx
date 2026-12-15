import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, progress, radius, space, touch, type Progress } from '@/theme/tokens';
import { Checkbox } from './Checkbox';
import { Sheet } from './Sheet';

export interface JumpSection {
  key: string;
  title: string;
  status: Progress;
}

/**
 * Floating "Sections" button for long forms. Lists every section in red (not started), yellow (in progress)
 * or green (done), so jumping around the form never hides a part that is still empty.
 */
export function SectionJump({ sections, onJump }: { sections: JumpSection[]; onJump: (key: string) => void }) {
  const [open, setOpen] = useState(false);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const left = sections.filter((s) => s.status !== 'done').length;
  const shown = onlyOpen ? sections.filter((s) => s.status !== 'done') : sections;
  return (
    <>
      <View style={styles.wrap} pointerEvents="box-none">
        <Pressable
          onPress={() => setOpen(true)}
          style={styles.fab}
          accessibilityRole="button"
          accessibilityLabel={`Jump to a section. ${left} of ${sections.length} not finished`}
        >
          <Text style={styles.fabText}>☰ Sections</Text>
          {left > 0 && (
            <View style={styles.count}>
              <Text style={styles.countText}>{left}</Text>
            </View>
          )}
        </Pressable>
      </View>
      <Sheet visible={open} title="Jump to a section" onClose={() => setOpen(false)} scroll>
        <Checkbox checked={onlyOpen} onChange={setOnlyOpen} label="Only show parts that are not finished" />
        {shown.length === 0 && <Text style={styles.empty}>Every section is done.</Text>}
        {shown.map((s, i) => (
          <Pressable
            key={s.key}
            onPress={() => {
              setOpen(false);
              onJump(s.key);
            }}
            style={[styles.row, { backgroundColor: progress[s.status].bg }]}
            accessibilityRole="button"
            accessibilityLabel={`${s.title}, ${progress[s.status].label}`}
          >
            <View style={[styles.dot, { backgroundColor: progress[s.status].fg }]} />
            <Text style={styles.rowTitle}>
              {sections.indexOf(s) + 1}. {s.title}
            </Text>
            <Text style={[styles.rowState, { color: progress[s.status].fg }]}>{progress[s.status].label}</Text>
          </Pressable>
        ))}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.lg, bottom: space.xl + 72 },
  fab: {
    minHeight: touch.min,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: color.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    elevation: 4,
  },
  fabText: { fontFamily: font.semibold, fontSize: 14, color: color.textOnPrimary },
  count: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: color.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  countText: { fontFamily: font.bold, fontSize: 12, color: color.textOnPrimary },
  empty: { fontFamily: font.regular, fontSize: 14, color: color.textMuted, marginVertical: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, borderRadius: radius.md, paddingHorizontal: space.lg, marginTop: space.sm },
  dot: { width: 12, height: 12, borderRadius: 6 },
  rowTitle: { flex: 1, fontFamily: font.medium, fontSize: 15, color: color.text },
  rowState: { fontFamily: font.semibold, fontSize: 12 },
});
