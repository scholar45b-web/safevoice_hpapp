import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, EmptyState, Screen, SearchBar, Subtitle, Title, useToast } from '@/components';
import { getEvent, needsHelp, setHelp, volunteersFor } from '@/db/adminRepo';
import { getClient } from '@/db/repo';
import type { HelpStatus, VolunteerForEvent } from '@/db/types';
import { VolunteerRow } from '@/features/admin/VolunteerRow';
import { VolunteerSheet } from '@/features/admin/VolunteerSheet';
import { dayShort } from '@/lib/dates';
import { matches, toggle } from '@/lib/search';
import { useQuery } from '@/lib/useQuery';
import { labelsOf } from '@/lib/volunteerLabels';
import { color, font, fs, radius, space } from '@/theme/tokens';

/**
 * The volunteer database. Opened from a red delivery or event card it is for that one job: call someone,
 * then mark Can help or Can't. Can help counts towards green on the schedule.
 */
export default function Volunteers() {
  const { eventId } = useLocalSearchParams<{ eventId?: string }>();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const { data: event, reload: reloadEvent } = useQuery(() => (eventId ? getEvent(eventId) : Promise.resolve(null)), [eventId]);
  const { data: area } = useQuery(async () => (event?.client_id ? ((await getClient(event.client_id))?.area ?? null) : null), [event?.client_id]);
  const { data: list = [], reload } = useQuery(() => volunteersFor(eventId ?? null, area ?? null), [eventId, area]);

  const answer = async (v: VolunteerForEvent, status: HelpStatus) => {
    if (!event) return;
    await setHelp(event.id, v, status);
    reload();
    reloadEvent();
    if (status === 'CONFIRMED') toast(`${v.name} is helping`);
  };
  const called = async (v: VolunteerForEvent) => {
    // Note the call (unless they already answered), so the next admin sees who was asked.
    if (event && !v.help_status) {
      await setHelp(event.id, v, 'ASKED');
      reload();
    }
  };

  const short = event ? needsHelp(event) : false;
  const known = [...new Set(list.flatMap(labelsOf))];
  const shown = list.filter((v) => picked.every((l) => labelsOf(v).includes(l)) && matches(q, [v.name, v.area, v.phone, v.notes, ...labelsOf(v)]));
  return (
    <Screen footer={<Button label="+ Add a volunteer" variant="secondary" onPress={() => setAdding(true)} />}>
      <AppHeader action="Back" />
      <Title>Volunteers</Title>
      {event ? (
        <>
          <Subtitle>{`${dayShort(event.event_date)}${event.start_time ? ` ${event.start_time}` : ''} · ${event.title}${event.client_name ? ` → ${event.client_name}` : ''}`}</Subtitle>
          <View style={[styles.need, short ? styles.needBad : styles.needOk]}>
            <Text style={[styles.needText, { color: short ? color.danger : color.success }]}>
              {short ? `${event.confirmed} of ${event.volunteers_needed} confirmed: still need ${event.volunteers_needed - event.confirmed}` : `All ${event.volunteers_needed} confirmed`}
            </Text>
          </View>
        </>
      ) : (
        <Subtitle>{`${list.length} active volunteers`}</Subtitle>
      )}
      {list.length > 0 && (
        <SearchBar value={q} onChange={setQ} placeholder="Search name, area or label" chips={known.map((l) => ({ value: l, label: l }))} selected={picked} onToggle={(l) => setPicked((c) => toggle(c, l))} shown={shown.length} total={list.length} />
      )}
      {list.length === 0 && <EmptyState title="No volunteers yet" hint="Add the people Hope Place can call for deliveries and events." />}
      {list.length > 0 && shown.length === 0 && <EmptyState title="No one matches" hint="Try fewer words or take a label off." />}
      {shown.map((v) => (
        <VolunteerRow key={v.id} v={v} forEvent={!!event} onAnswer={(s) => answer(v, s)} onCalled={() => called(v)} onOpen={() => router.push({ pathname: '/admin/volunteer/[id]', params: { id: v.id } })} />
      ))}
      {event && <Button label="Back to schedule" variant="soft" onPress={() => router.back()} />}
      <VolunteerSheet visible={adding} onClose={() => (setAdding(false), reload())} known={known} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  need: { borderRadius: radius.md, padding: space.md, marginBottom: space.lg },
  needOk: { backgroundColor: color.primaryTint },
  needBad: { backgroundColor: color.bannerBg },
  needText: { fontFamily: font.semibold, fontSize: fs(14) },
});
