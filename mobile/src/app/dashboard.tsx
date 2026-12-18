import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { AdminHome } from '@/features/admin/AdminHome';
import { EmptyState, HOME_NAV_SPACE, HomeHeader, HomeNav, Screen, VisitCard } from '@/components';
import { listVisitsByDate } from '@/db/repo';
import { dayCaps, todayKey } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, space } from '@/theme/tokens';

/** Mockup 1, the main menu: today's visits first, each card opens that visit. The admin gets their own Today. */
export default function Today() {
  const { staff } = useAuth();
  return staff?.role === 'ADMIN' ? <AdminHome /> : <CaseworkerToday />;
}

function CaseworkerToday() {
  const { staff } = useAuth();
  const today = todayKey();
  const mine = staff?.id ?? null;
  const { data: visits = [] } = useQuery(() => listVisitsByDate(today, mine), [today, mine]);
  const count = visits.length;

  return (
    <Screen header={<HomeHeader line={`TODAY · ${dayCaps(today)}`} />} overlay={<HomeNav active="today" />} contentStyle={styles.content}>
      <Text style={styles.overline} accessibilityRole="header">
        {count === 1 ? '1 VISIT TODAY' : `${count} VISITS TODAY`}
      </Text>
      {count === 0 && <EmptyState title="No visits today" hint="Tap Schedule to book one." />}
      {visits.map((v) => (
        <VisitCard key={v.id} visit={v} onPress={() => router.push({ pathname: '/visit/[id]/tools', params: { id: v.id } })} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: space.xl, paddingBottom: HOME_NAV_SPACE },
  overline: { fontFamily: font.semibold, fontSize: fs(14), letterSpacing: 2.5, color: color.primary, marginBottom: space.md },
});
