import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { Button, ChipSelect, ConfirmDialog, DayToneLegend, HOME_NAV_SPACE, HomeHeader, HomeNav, MonthCalendar, Screen, Sheet, SlotRow, useToast } from '@/components';
import { listAreas, listVisitsByDate, saveRow, visitCountsInMonth } from '@/db/repo';
import type { VisitWithClient } from '@/db/types';
import { dayShort, fromDateKey, todayKey } from '@/lib/dates';
import { dayRows, dayToneFor, SLOTS_PER_DAY } from '@/lib/slots';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, space, touch } from '@/theme/tokens';

const ALL_AREAS = 'All areas';
const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

/** Mockup 2: the month on top, coloured by how booked each day is, and the chosen day's six slots below. */
export default function Schedule() {
  const { staff } = useAuth();
  const toast = useToast();
  const [date, setDate] = useState(todayKey());
  const [month, setMonth] = useState<[number, number]>(() => {
    const d = fromDateKey(todayKey());
    return [d.getFullYear(), d.getMonth()];
  });
  const [area, setArea] = useState<string>(ALL_AREAS);
  const [more, setMore] = useState<VisitWithClient | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<VisitWithClient | null>(null);

  const mine = staff?.role === 'ADMIN' ? null : staff?.id;
  const areaFilter = area === ALL_AREAS ? null : area;
  const { data: areas = [] } = useQuery(listAreas, []);
  const { data: visits = [] } = useQuery(() => listVisitsByDate(date, mine, areaFilter), [date, mine, areaFilter]);
  const { data: counts = {} } = useQuery(() => visitCountsInMonth(month[0], month[1], mine), [month[0], month[1], mine]);
  const booked = counts[date] ?? 0;

  const book = (slot: string) => router.push({ pathname: '/schedule/new', params: { date, time: slot } });
  const open = (v: VisitWithClient) => router.push({ pathname: '/visit/[id]/tools', params: { id: v.id } });

  return (
    <Screen header={<HomeHeader line={`SCHEDULE · ${MONTHS[month[1]]}`} />} overlay={<HomeNav active="schedule" />} contentStyle={styles.content}>
      <View style={styles.titleRow}>
        <Text style={styles.title} accessibilityRole="header">
          Home visit schedule
        </Text>
        <Pressable onPress={() => router.dismissTo('/dashboard')} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back to today">
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
      </View>
      <Button label="＋ Add booking" onPress={() => router.push({ pathname: '/schedule/new', params: { date } })} style={styles.add} />
      <MonthCalendar bare selected={date} onSelect={setDate} onMonthChange={(y, m) => setMonth([y, m])} toneFor={(k) => dayToneFor(counts[k] ?? 0)} />
      <DayToneLegend />

      <View style={styles.dayRow}>
        <Text style={styles.day}>{dayShort(date)}</Text>
        <Text style={styles.count}>
          {booked} of {SLOTS_PER_DAY} booked
        </Text>
      </View>
      {areas.length > 1 && <ChipSelect options={[ALL_AREAS, ...areas]} value={area} onChange={setArea} />}
      {dayRows(visits).map((r) =>
        r.kind === 'free' ? (
          <SlotRow key={`free-${r.slot}`} time={r.time} onPress={() => book(r.slot)} />
        ) : (
          <SlotRow key={r.visit.id} time={r.time} visit={r.visit} onPress={() => open(r.visit)} onMore={() => setMore(r.visit)} />
        ),
      )}

      <Sheet visible={!!more} title={more?.client_name ?? ''} onClose={() => setMore(null)}>
        <View style={{ gap: space.md }}>
          <Button
            label="Reschedule"
            onPress={() => {
              const v = more!;
              setMore(null);
              router.push({ pathname: '/schedule/new', params: { visitId: v.id, clientId: v.client_id } });
            }}
          />
          <Button
            label="Open client profile"
            variant="secondary"
            onPress={() => {
              const id = more!.client_id;
              setMore(null);
              router.push({ pathname: '/clients/[id]', params: { id } });
            }}
          />
          <Button
            label="Cancel visit"
            variant="secondary"
            onPress={() => {
              setConfirmCancel(more);
              setMore(null);
            }}
          />
        </View>
      </Sheet>

      <ConfirmDialog
        visible={!!confirmCancel}
        title="Cancel this visit?"
        message={`The visit with ${confirmCancel?.client_name ?? ''} will be removed from the day. You can book a new one later.`}
        confirmLabel="Cancel visit"
        cancelLabel="Keep"
        destructive
        onCancel={() => setConfirmCancel(null)}
        onConfirm={async () => {
          await saveRow('visits', { id: confirmCancel!.id, status: 'CANCELLED' });
          setConfirmCancel(null);
          toast('Visit cancelled');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: space.lg, paddingBottom: HOME_NAV_SPACE },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.sm },
  title: { fontFamily: font.bold, fontSize: fs(24), color: color.text, flex: 1 },
  back: { minHeight: touch.min, minWidth: touch.min, justifyContent: 'center', alignItems: 'flex-end' },
  backText: { fontFamily: font.semibold, fontSize: fs(16), color: color.primary },
  add: { marginBottom: space.md },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderTopWidth: 1, borderTopColor: color.divider, paddingTop: space.md, marginBottom: space.md },
  day: { fontFamily: font.bold, fontSize: fs(20), color: color.text },
  count: { fontFamily: font.regular, fontSize: fs(15), color: color.textMuted },
});
