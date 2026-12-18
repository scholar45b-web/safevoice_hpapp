import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, EmptyState, HOME_NAV_SPACE, HomeNav, MonthCalendar, Screen } from '@/components';
import { eventCounts, eventsOn } from '@/db/adminRepo';
import type { EventType } from '@/db/types';
import { EventCard } from '@/features/admin/EventCard';
import { shiftDay } from '@/features/admin/format';
import { WeekStrip } from '@/features/admin/WeekStrip';
import { dayCaps, todayKey } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

const TABS: [EventType, string, string, string][] = [
  ['MEETING', 'Meetings', 'MEETING', 'MEETINGS'],
  ['EVENT', 'Events', 'EVENT', 'EVENTS'],
  ['DELIVERY', 'Deliveries', 'DELIVERY', 'DELIVERIES'],
];

/** The admin's own schedule: a top toggle between meetings, events and goods deliveries. */
export default function AdminSchedule() {
  const [type, setType] = useState<EventType>('DELIVERY');
  const [weekStart, setWeekStart] = useState(todayKey());
  const [day, setDay] = useState(todayKey());
  const [view, setView] = useState<'week' | 'month'>('month');
  const [month, setMonth] = useState(() => todayKey().slice(0, 7));
  const { data: monthCounts = {} } = useQuery(() => eventCounts(`${month}-01`, `${month}-31`, type), [month, type]);
  const pickDay = (d: string) => {
    setDay(d);
    setWeekStart(d);
  };
  const { data: counts = {} } = useQuery(() => eventCounts(weekStart, shiftDay(weekStart, 6), type), [weekStart, type]);
  const { data: events = [] } = useQuery(() => eventsOn(day, type), [day, type]);
  const [, , one, many] = TABS.find((t) => t[0] === type)!;
  const n = events.length;

  return (
    <Screen overlay={<HomeNav active="schedule" />} contentStyle={styles.content}>
      <Text style={styles.title} accessibilityRole="header">
        Schedule
      </Text>
      <View style={styles.toggle} accessibilityRole="tablist">
        {TABS.map(([t, label]) => (
          <Pressable key={t} onPress={() => setType(t)} style={[styles.seg, type === t && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: type === t }}>
            <Text style={[styles.segText, type === t && styles.segTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.weekNav}>
        {view === 'week' ? (
          <>
            <Pressable onPress={() => setWeekStart(shiftDay(weekStart, -7))} hitSlop={8} accessibilityRole="button">
              <Text style={styles.link}>‹ Week before</Text>
            </Pressable>
            <Pressable onPress={() => setWeekStart(shiftDay(weekStart, 7))} hitSlop={8} accessibilityRole="button">
              <Text style={styles.link}>Next week ›</Text>
            </Pressable>
          </>
        ) : (
          <View />
        )}
        <Pressable
          onPress={() => (setView(view === 'week' ? 'month' : 'week'), setMonth(day.slice(0, 7)))}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={view === 'week' ? 'Show the whole month' : 'Show one week'}
        >
          <Text style={styles.link}>{view === 'week' ? 'Month view' : 'Week view'}</Text>
        </Pressable>
      </View>
      {view === 'week' ? (
        <WeekStrip start={weekStart} value={day} counts={counts} onChange={setDay} />
      ) : (
        <MonthCalendar
          selected={day}
          onSelect={pickDay}
          marked={Object.keys(monthCounts)}
          onMonthChange={(y, m) => setMonth(`${y}-${String(m + 1).padStart(2, '0')}`)}
        />
      )}
      <Text style={styles.overline}>{`${dayCaps(day)} · ${n === 1 ? `1 ${one}` : `${n} ${many}`}`}</Text>
      {n === 0 && <EmptyState title={`No ${many.toLowerCase()} this day`} />}
      {events.map((e) => (
        <EventCard
          key={e.id}
          event={e}
          onPress={() => router.push({ pathname: '/admin/event', params: { id: e.id } })}
          onFindHelp={() => router.push({ pathname: '/admin/volunteers', params: { eventId: e.id } })}
        />
      ))}
      <Button label={`+ Add ${one.toLowerCase()}`} variant="secondary" onPress={() => router.push({ pathname: '/admin/event', params: { type, date: day } })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: space.xl, paddingBottom: HOME_NAV_SPACE },
  title: { fontFamily: font.semibold, fontSize: fs(28), color: color.text, marginBottom: space.lg },
  toggle: { flexDirection: 'row', backgroundColor: color.surfaceMuted, borderRadius: radius.pill, padding: 4, marginBottom: space.lg },
  seg: { flex: 1, minHeight: touch.min - 4, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: color.primary },
  segText: { fontFamily: font.medium, fontSize: fs(14), color: color.text },
  segTextOn: { fontFamily: font.semibold, color: color.textOnPrimary },
  weekNav: { flexDirection: 'row', justifyContent: 'space-between', gap: space.lg, marginBottom: space.sm, minHeight: touch.min, alignItems: 'center' },
  link: { fontFamily: font.semibold, fontSize: fs(14), color: color.primary },
  overline: { fontFamily: font.semibold, fontSize: fs(14), letterSpacing: 2, color: color.primary, marginBottom: space.md },
});
