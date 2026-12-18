import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components';
import type { ReportWithClient } from '@/db/types';
import { dmy } from '@/features/report/reportDraft';
import { color, font, fs, radius, space } from '@/theme/tokens';

/** One report waiting for review, in the same card shape as the caseworker's visit stack. */
export function ReportStackCard({ report, onPress }: { report: ReportWithClient; onPress: () => void }) {
  const fresh = report.status === 'SENT';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
      accessibilityRole="button"
      accessibilityLabel={`${report.client_name}, from ${report.staff_name ?? 'a caseworker'}, ${fresh ? 'new' : 'opened'}`}
      accessibilityHint="Opens the report to review"
    >
      <Avatar name={report.client_name} size={44} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {report.client_name} · {report.client_no ?? 'Pending ID'}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          From {report.staff_name ?? 'caseworker'} · visit report {dmy(report.report_date)}
        </Text>
      </View>
      <View style={styles.side}>
        <Text style={[styles.badge, fresh && styles.badgeNew]}>{fresh ? 'NEW' : 'OPENED'}</Text>
        <Text style={styles.review}>Review ›</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderLeftWidth: 6,
    borderLeftColor: color.primary,
    padding: space.lg,
    marginBottom: space.md,
    elevation: 1,
    shadowColor: color.shadow,
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  body: { flex: 1, gap: 2 },
  name: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  meta: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  side: { alignItems: 'flex-end', gap: space.sm },
  badge: { fontFamily: font.semibold, fontSize: fs(11), letterSpacing: 1, color: color.textMuted, backgroundColor: color.surfaceMuted, paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, overflow: 'hidden' },
  badgeNew: { color: color.primary, backgroundColor: color.primaryTint },
  review: { fontFamily: font.semibold, fontSize: fs(13), color: color.primary },
});
