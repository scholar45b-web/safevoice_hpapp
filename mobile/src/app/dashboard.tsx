import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { AdminHome } from '@/features/admin/AdminHome';
import { EmptyState, HOME_NAV_SPACE, HomeHeader, Screen, SearchBar, VisitCard, visitTypeLabel } from '@/components';
import { listVisitsByDate } from '@/db/repo';
import { dayCaps, todayKey } from '@/lib/dates';
import { matches, toggle } from '@/lib/search';
import { useQuery } from '@/lib/useQuery';
import type { VisitType } from '@/db/types';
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
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const types = [...new Set(visits.map((v) => v.type))] as VisitType[];
  const shown = visits.filter((v) => (!picked.length || picked.includes(v.type)) && matches(q, [v.client_name, v.client_no, v.address, v.time_slot, visitTypeLabel(v.type)]));

  return (
    <Screen header={<HomeHeader line={`TODAY · ${dayCaps(today)}`} />} contentStyle={styles.content}>
      <Text style={styles.overline} accessibilityRole="header">
        {count === 1 ? '1 VISIT TODAY' : `${count} VISITS TODAY`}
      </Text>
      {count > 1 && (
        <SearchBar value={q} onChange={setQ} placeholder="Search client, number or address" chips={types.map((t) => ({ value: t, label: visitTypeLabel(t) }))} selected={picked} onToggle={(t) => setPicked((c) => toggle(c, t))} shown={shown.length} total={count} />
      )}
      {count === 0 && <EmptyState title="No visits today" hint="Tap Schedule to book one." />}
      {count > 0 && shown.length === 0 && <EmptyState title="No visit matches" hint="Try fewer words or take a filter off." />}
      {shown.map((v) => (
        <VisitCard key={v.id} visit={v} onPress={() => router.push({ pathname: '/visit/[id]/tools', params: { id: v.id } })} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: space.xl, paddingBottom: HOME_NAV_SPACE },
  overline: { fontFamily: font.semibold, fontSize: fs(14), letterSpacing: 2.5, color: color.primary, marginBottom: space.md },
});
