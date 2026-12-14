import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { AppHeader, Button, ChipSelect, ConfirmDialog, EmptyState, FloatingNav, Heading, MonthCalendar, Screen, Sheet, Stat, Subtitle, Title, useToast } from '@/components';
import { dayCounts, listAreas, listVisitsByDate, saveRow, visitDatesInMonth } from '@/db/repo';
import type { VisitWithClient } from '@/db/types';
import { longDate, todayKey } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { color, font, space, touch } from '@/theme/tokens';

const ALL_AREAS = 'All areas';
const STATUS_LABEL: Record<string, string> = { PLANNED: 'Scheduled', CONFIRMED: 'Confirmed', DONE: 'Done', CANCELLED: 'Cancelled' };

/** Wireframes p3 and p4: the caseworker's field day. */
export default function FieldDay() {
  const { staff } = useAuth();
  const toast = useToast();
  const [date, setDate] = useState(todayKey());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [month, setMonth] = useState<[number, number]>([new Date().getFullYear(), new Date().getMonth()]);
  const [selected, setSelected] = useState<VisitWithClient | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<VisitWithClient | null>(null);

  const [area, setArea] = useState<string>(ALL_AREAS);

  const mine = staff?.role === 'ADMIN' ? null : staff?.id;
  const areaFilter = area === ALL_AREAS ? null : area;
  const { data: areas = [] } = useQuery(listAreas, []);
  const { data: visits = [] } = useQuery(() => listVisitsByDate(date, mine, areaFilter), [date, mine, areaFilter]);
  const { data: counts } = useQuery(() => dayCounts(date, mine), [date, mine]);
  const { data: marked = [] } = useQuery(() => visitDatesInMonth(month[0], month[1]), [month[0], month[1]]);

  return (
    <Screen footer={<Button label="Add Booking" onPress={() => router.push('/schedule/new')} />} overlay={<FloatingNav />}>
      <AppHeader action="Fieldwork" onAction={() => router.dismissTo('/dashboard')} />
      <Pressable onPress={() => setCalendarOpen(!calendarOpen)} accessibilityRole="button" accessibilityHint="Opens the calendar">
        <Title>{date === todayKey() ? 'Your field day' : 'Field day'}</Title>
        <Subtitle>
          {longDate(date)} {calendarOpen ? '▴' : '▾'}
        </Subtitle>
      </Pressable>
      {calendarOpen && (
        <MonthCalendar
          selected={date}
          marked={marked}
          onMonthChange={(y, m) => setMonth([y, m])}
          onSelect={(k) => {
            setDate(k);
            setCalendarOpen(false);
          }}
        />
      )}
      <View style={styles.stats}>
        <Stat value={counts?.visits ?? 0} label={date === todayKey() ? "Today's visits" : 'Visits'} />
        <Stat value={counts?.pendingSync ?? 0} label="Pending sync" />
        <Stat value={counts?.followUps ?? 0} label="Follow-up" />
      </View>

      <Heading>{date === todayKey() ? "Today's Visits" : 'Visits'}</Heading>
      {areas.length > 1 && <ChipSelect options={[ALL_AREAS, ...areas]} value={area} onChange={setArea} />}
      {visits.length === 0 && (
        <EmptyState
          title={areaFilter ? `No visits in ${areaFilter} on this day` : 'No visits on this day'}
          hint={areaFilter ? 'Choose All areas to see the rest of the day.' : 'Tap Add Booking to plan one.'}
        />
      )}
      {visits.map((v) => (
        <Pressable key={v.id} onPress={() => setSelected(v)} style={styles.visit} accessibilityRole="button" accessibilityLabel={`${v.time_slot ?? ''} ${v.client_name}`}>
          <View style={styles.visitTop}>
            <Text style={styles.time}>{v.time_slot ?? 'Any time'}</Text>
            <Text style={styles.status}>{STATUS_LABEL[v.status]}</Text>
          </View>
          <View style={styles.visitRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.client}>{v.client_name}</Text>
              <Text style={styles.place}>
                {v.address ?? v.client_area ?? ''} · {v.client_no ?? 'Pending ID'}
              </Text>
            </View>
            <Pressable onPress={() => setConfirmCancel(v)} style={styles.trash} accessibilityRole="button" accessibilityLabel={`Cancel visit with ${v.client_name}`}>
              <Text style={styles.trashIcon}>🗑</Text>
            </Pressable>
          </View>
        </Pressable>
      ))}

      <Sheet visible={!!selected} title={selected?.client_name ?? ''} onClose={() => setSelected(null)}>
        <View style={{ gap: space.md }}>
          <Button
            label="Start home visit"
            onPress={() => {
              const id = selected!.id;
              setSelected(null);
              router.push({ pathname: '/visit/[id]', params: { id } });
            }}
          />
          <Button
            label="Reschedule"
            variant="secondary"
            onPress={() => {
              const v = selected!;
              setSelected(null);
              router.push({ pathname: '/schedule/new', params: { visitId: v.id, clientId: v.client_id } });
            }}
          />
          <Button
            label="Open client profile"
            variant="secondary"
            onPress={() => {
              const id = selected!.client_id;
              setSelected(null);
              router.push({ pathname: '/clients/[id]', params: { id } });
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
  stats: { flexDirection: 'row', paddingVertical: space.lg, borderBottomWidth: 1, borderBottomColor: color.divider },
  visit: { paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: color.divider },
  visitTop: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { fontFamily: font.medium, fontSize: 12, color: color.text },
  status: { fontFamily: font.regular, fontSize: 12, color: color.textMuted },
  visitRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  client: { fontFamily: font.semibold, fontSize: 17, color: color.text },
  place: { fontFamily: font.regular, fontSize: 13, color: color.textMuted, marginTop: 2 },
  trash: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  trashIcon: { fontSize: 18 },
});
