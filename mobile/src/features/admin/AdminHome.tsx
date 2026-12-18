import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { EmptyState, HOME_NAV_SPACE, HomeHeader, HomeNav, Screen } from '@/components';
import { reviewQueue } from '@/db/adminRepo';
import { dayCaps, todayKey } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, space } from '@/theme/tokens';
import { FundsCard } from './FundsCard';
import { ReportStackCard } from './ReportStackCard';

/** The admin's Today: money in today, then the caseworker reports waiting for review (newest on top). */
export function AdminHome() {
  const today = todayKey();
  const { data: reports = [] } = useQuery(reviewQueue, []);
  const n = reports.length;
  return (
    <Screen header={<HomeHeader line={`TODAY · ${dayCaps(today)}`} />} overlay={<HomeNav active="today" />} contentStyle={styles.content}>
      <FundsCard />
      <Text style={styles.overline} accessibilityRole="header">
        {n === 1 ? '1 REPORT TO REVIEW' : `${n} REPORTS TO REVIEW`}
      </Text>
      {n === 0 && <EmptyState title="Nothing to review" hint="Reports caseworkers send from a visit show up here after they sync." />}
      {reports.map((r) => (
        <ReportStackCard key={r.id} report={r} onPress={() => router.push({ pathname: '/report/[id]', params: { id: r.id } })} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: space.xl, paddingBottom: HOME_NAV_SPACE },
  overline: { fontFamily: font.semibold, fontSize: fs(14), letterSpacing: 2.5, color: color.primary, marginBottom: space.md },
});
