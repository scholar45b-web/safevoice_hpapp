import { StyleSheet, Text, View } from 'react-native';
import { Heading } from '@/components';
import { listReviews } from '@/db/adminRepo';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, space } from '@/theme/tokens';
import { PART_NAMES } from './reviewActions';

const VERB = { APPROVE: 'Approved', REJECT: 'Sent back', EDIT: 'Edited' } as const;

/** What happened to this report so far, newest first. */
export function ReviewHistory({ reportId }: { reportId: string }) {
  const { data: rows = [] } = useQuery(() => listReviews(reportId), [reportId]);
  if (!rows.length) return null;
  return (
    <View style={styles.wrap}>
      <Heading>History</Heading>
      {rows.map((r) => {
        const parts = r.changed_fields ? (JSON.parse(r.changed_fields) as string[]).map((p) => PART_NAMES[p] ?? p).join(', ') : '';
        return (
          <View key={r.id} style={styles.row}>
            <Text style={styles.what}>
              {VERB[r.action]} by {r.admin_name ?? 'admin'} · {new Date(r.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
            </Text>
            {!!r.reason && <Text style={styles.detail}>{r.reason}</Text>}
            {!!parts && <Text style={styles.detail}>Changed: {parts}</Text>}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: space.xl },
  row: { paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: color.divider, gap: 2 },
  what: { fontFamily: font.semibold, fontSize: fs(14), color: color.text },
  detail: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
});
