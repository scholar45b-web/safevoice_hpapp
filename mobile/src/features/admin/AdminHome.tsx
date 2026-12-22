import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { EmptyState, HOME_NAV_SPACE, HomeHeader, HomeNav, Screen, SearchBar } from '@/components';
import { reviewQueue } from '@/db/adminRepo';
import { dayCaps, todayKey } from '@/lib/dates';
import { matches, toggle } from '@/lib/search';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, space, touch } from '@/theme/tokens';
import { FundsCard } from './FundsCard';
import { ReportStackCard } from './ReportStackCard';

/** The admin's Today: money in today, then the caseworker reports waiting for review (newest on top). */
export function AdminHome() {
  const today = todayKey();
  const { data: reports = [] } = useQuery(reviewQueue, []);
  const n = reports.length;
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const shown = reports.filter((r) => (!picked.length || picked.includes(r.status)) && matches(q, [r.client_name, r.client_no, r.staff_name]));
  return (
    <Screen header={<HomeHeader line={`TODAY · ${dayCaps(today)}`} />} overlay={<HomeNav active="today" />} contentStyle={styles.content}>
      <FundsCard />
      <Text style={styles.overline} accessibilityRole="header">
        {n === 1 ? '1 REPORT TO REVIEW' : `${n} REPORTS TO REVIEW`}
      </Text>
      <View style={styles.links}>
        <Pressable onPress={() => router.push('/report/inbox')} style={styles.link} accessibilityRole="button" accessibilityHint="Every report, approved and sent back too">
          <Text style={styles.linkText}>All reports ›</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/admin/history')} style={styles.link} accessibilityRole="button" accessibilityHint="Find earlier records by IC or name">
          <Text style={styles.linkText}>History check ›</Text>
        </Pressable>
      </View>
      {n > 1 && (
        <SearchBar
          value={q}
          onChange={setQ}
          placeholder="Search client or social worker"
          chips={[{ value: 'SENT', label: 'Not opened' }, { value: 'READ', label: 'Opened' }]}
          selected={picked}
          onToggle={(st) => setPicked((c) => toggle(c, st))}
          shown={shown.length}
          total={n}
        />
      )}
      {n === 0 && <EmptyState title="Nothing to review" hint="Reports caseworkers send from a visit show up here after they sync." />}
      {n > 0 && shown.length === 0 && <EmptyState title="No report matches" hint="Try fewer words or take a filter off." />}
      {shown.map((r) => (
        <ReportStackCard key={r.id} report={r} onPress={() => router.push({ pathname: '/report/[id]', params: { id: r.id } })} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: space.xl, paddingBottom: HOME_NAV_SPACE },
  overline: { fontFamily: font.semibold, fontSize: fs(14), letterSpacing: 2.5, color: color.primary, marginBottom: space.xs },
  links: { flexDirection: 'row', gap: space.lg, marginBottom: space.md },
  link: { minHeight: touch.min, justifyContent: 'center' },
  linkText: { fontFamily: font.semibold, fontSize: fs(15), color: color.primary },
});
