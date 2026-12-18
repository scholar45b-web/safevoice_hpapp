import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { VisitType, VisitWithClient } from '@/db/types';
import { color, font, fs, radius, space, visitTone } from '@/theme/tokens';
import { Icon } from './Icon';

const TYPE_LABEL: Record<VisitType, string> = { INITIAL: 'New intake', FOLLOW_UP: 'Follow-up', REASSESSMENT: 'Reassessment' };
export const visitTypeLabel = (t: VisitType) => TYPE_LABEL[t] ?? 'Visit';

/** Mockup 1: time at the top left, the kind of visit at the top right. New intakes stay reddish; done visits fade. */
export function VisitCard({ visit, onPress }: { visit: VisitWithClient; onPress: () => void }) {
  const intake = visit.type === 'INITIAL' && visit.status !== 'DONE';
  const done = visit.status === 'DONE';
  const label = `${visitTypeLabel(visit.type)}${done ? ' · Done' : ''}`;
  const place = visit.address || visit.client_area || 'No address yet';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, intake && styles.intakeCard, done && styles.doneCard, pressed && { opacity: 0.8 }]}
      accessibilityRole="button"
      accessibilityLabel={`${visit.time_slot ?? 'Any time'}, ${visit.client_name}, ${label}`}
      accessibilityHint="Opens the house visit"
    >
      <View style={styles.top}>
        <Text style={[styles.time, intake && styles.intakeTime, done && styles.doneTime]}>{visit.time_slot ?? 'Any time'}</Text>
        <Text style={[styles.badge, intake && styles.intakeBadge, done && styles.doneText]}>{label.toUpperCase()}</Text>
      </View>
      <Text style={[styles.name, done && styles.doneText]}>{visit.client_name}</Text>
      <View style={styles.placeRow}>
        <Icon name="📍" size={14} tint={done ? color.textMuted : color.primary} />
        <Text style={[styles.place, styles.placeText, done && styles.doneText]} numberOfLines={1}>
          {place} · {visit.client_no ?? 'Pending ID'}
        </Text>
      </View>
      {intake && (
        <View style={styles.warnRow}>
          <Text style={styles.warn}>⚠ Needs the full intake form and consent</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  placeText: { flexShrink: 1 },
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderLeftWidth: 6,
    borderLeftColor: color.primary,
    padding: space.lg,
    marginBottom: space.md,
    gap: space.xs,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  intakeCard: { backgroundColor: visitTone.intakeBg, borderLeftColor: visitTone.intake },
  doneCard: { borderLeftColor: visitTone.doneBar, elevation: 0, shadowOpacity: 0 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm, marginBottom: space.xs },
  time: { fontFamily: font.semibold, fontSize: fs(15), color: color.primary, backgroundColor: color.primaryTint, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 3, overflow: 'hidden' },
  intakeTime: { color: visitTone.intake, backgroundColor: visitTone.intakeTint },
  doneTime: { color: visitTone.doneText },
  badge: { fontFamily: font.semibold, fontSize: fs(11), letterSpacing: 1.5, color: color.text, borderWidth: 1, borderColor: color.border, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 4, overflow: 'hidden' },
  intakeBadge: { color: visitTone.intake, backgroundColor: visitTone.intakeTint, borderColor: visitTone.intakeTint },
  name: { fontFamily: font.bold, fontSize: fs(20), color: color.text },
  place: { fontFamily: font.regular, fontSize: fs(14), color: color.textMuted },
  doneText: { color: visitTone.doneText },
  warnRow: { borderTopWidth: 1, borderTopColor: visitTone.intakeTint, marginTop: space.sm, paddingTop: space.sm },
  warn: { fontFamily: font.medium, fontSize: fs(14), color: visitTone.intake },
});
