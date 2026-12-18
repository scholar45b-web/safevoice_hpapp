import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { VisitWithClient } from '@/db/types';
import { color, font, fs, radius, space, touch, visitTone } from '@/theme/tokens';
import { visitTypeLabel } from './VisitCard';

/** Mockup 2: one row of the selected day. A free slot books; a visit opens; ⋯ holds reschedule and cancel. */
export function SlotRow({ time, visit, onPress, onMore }: { time: string; visit?: VisitWithClient; onPress: () => void; onMore?: () => void }) {
  if (!visit)
    return (
      <Pressable onPress={onPress} style={[styles.row, styles.free]} accessibilityRole="button" accessibilityLabel={`${time}, free. Tap to book`}>
        <Text style={[styles.freeTime]}>{time}</Text>
        <Text style={styles.freeText}>Free · tap to book</Text>
        <Text style={styles.plus}>+</Text>
      </Pressable>
    );
  const intake = visit.type === 'INITIAL' && visit.status !== 'DONE';
  const done = visit.status === 'DONE';
  const detail = [visitTypeLabel(visit.type), done ? 'done' : visit.address || visit.client_area].filter(Boolean).join(' · ');
  return (
    <View style={[styles.row, intake && styles.intake, done && styles.done]}>
      <Pressable onPress={onPress} style={styles.main} accessibilityRole="button" accessibilityLabel={`${time}, ${visit.client_name}, ${detail}`} accessibilityHint="Opens this visit">
        <Text style={[styles.time, intake && { color: visitTone.intake }, done && styles.faded]}>{time}</Text>
        <View style={styles.body}>
          <Text style={[styles.name, done && styles.faded]}>{visit.client_name}</Text>
          <Text style={[styles.sub, done && styles.faded]} numberOfLines={1}>
            {detail}
          </Text>
        </View>
      </Pressable>
      {onMore && (
        <Pressable onPress={onMore} hitSlop={4} style={styles.more} accessibilityRole="button" accessibilityLabel={`Reschedule or cancel the visit with ${visit.client_name}`}>
          <Text style={styles.moreText}>⋯</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 76,
    backgroundColor: color.surface,
    borderRadius: radius.md + 4,
    borderLeftWidth: 5,
    borderLeftColor: color.success,
    paddingLeft: space.lg,
    marginBottom: space.sm,
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 76 },
  intake: { backgroundColor: visitTone.intakeBg, borderLeftColor: visitTone.intake },
  done: { borderLeftColor: visitTone.doneBar, backgroundColor: color.bg },
  free: {
    minHeight: touch.min,
    backgroundColor: visitTone.freeBg,
    borderColor: visitTone.free,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderLeftWidth: 4,
    borderLeftColor: visitTone.free,
    paddingRight: space.lg,
    marginBottom: space.xs + 2,
  },
  freeTime: { width: 76, fontFamily: font.medium, fontSize: fs(14), color: visitTone.free },
  freeText: { flex: 1, fontFamily: font.medium, fontSize: fs(14), color: visitTone.free },
  time: { width: 76, fontFamily: font.semibold, fontSize: fs(17), color: color.primary },
  body: { flex: 1, paddingVertical: space.sm },
  name: { fontFamily: font.semibold, fontSize: fs(18), color: color.text },
  sub: { fontFamily: font.regular, fontSize: fs(14), color: color.textMuted, marginTop: 2 },
  faded: { color: visitTone.doneText },
  plus: { fontSize: fs(22), color: visitTone.free, fontFamily: font.semibold },
  more: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center', marginRight: space.xs },
  moreText: { fontSize: fs(22), color: color.textMuted },
});
