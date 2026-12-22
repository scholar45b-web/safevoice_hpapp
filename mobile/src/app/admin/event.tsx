import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { addMinutes, AppHeader, Button, ChipSelect, ClientPicker, ConfirmDialog, DateField, Heading, Helper, RadioList, Screen, TextField, TimeField, Title, useToast } from '@/components';
import { getEvent } from '@/db/adminRepo';
import { EventPlace, type PlaceMode } from '@/features/admin/EventPlace';
import { PhotoStrip } from '@/features/admin/PhotoStrip';
import { getDb } from '@/db/database';
import { listStaff, saveRow, softDelete } from '@/db/repo';
import type { EventType } from '@/db/types';
import { todayKey } from '@/lib/dates';
import { fullAddress, type Pin } from '@/lib/maps';
import { useQuery } from '@/lib/useQuery';
import { space } from '@/theme/tokens';

const TYPES: EventType[] = ['MEETING', 'EVENT', 'DELIVERY'];
const TYPE_LABEL = { MEETING: 'Meeting', EVENT: 'Event', DELIVERY: 'Delivery' } as const;
const NEEDED = ['0', '1', '2', '3', '4', '6'] as const;
const ROOMS = [
  { value: 'Main meeting room', title: 'Main meeting room' },
  { value: 'Office', title: 'Office' },
  { value: 'Other', title: 'Other', sub: 'Type the place below' },
];
const isRoom = (s: string) => ROOMS.some((r) => r.value === s && r.value !== 'Other');

/** Add or change a meeting, event or goods delivery on the admin's schedule. */
export default function EventForm() {
  const params = useLocalSearchParams<{ id?: string; type?: EventType; date?: string }>();
  const toast = useToast();
  const { data: existing } = useQuery(() => (params.id ? getEvent(params.id) : Promise.resolve(null)), [params.id]);
  const { data: staffList = [] } = useQuery(listStaff, []);
  const [type, setType] = useState<EventType>(params.type && TYPES.includes(params.type) ? params.type : 'DELIVERY');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(params.date ?? todayKey());
  const [time, setTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [room, setRoom] = useState('Main meeting room');
  const [location, setLocation] = useState('');
  const [mode, setMode] = useState<PlaceMode>('client');
  const [pin, setPin] = useState<Pin | null>(null);
  const [goods, setGoods] = useState('');
  const [needed, setNeeded] = useState<(typeof NEEDED)[number]>('1');
  const [client, setClient] = useState<{ id: string; name: string } | null>(null);
  const [invited, setInvited] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!existing) return;
    setType(existing.type);
    setTitle(existing.title);
    setDate(existing.event_date);
    setTime(existing.start_time ?? '');
    setEndTime(existing.end_time ?? '');
    const loc = existing.location ?? '';
    if (existing.type === 'MEETING') {
      setRoom(isRoom(loc) ? loc : loc ? 'Other' : 'Main meeting room');
      setLocation(isRoom(loc) ? '' : loc);
    } else setLocation(loc);
    setMode(existing.client_id ? 'client' : 'other');
    setPin(existing.latitude != null && existing.longitude != null ? { latitude: existing.latitude, longitude: existing.longitude } : null);
    setGoods(existing.goods_description ?? '');
    setNeeded((NEEDED.find((n) => Number(n) === existing.volunteers_needed) ?? '1') as (typeof NEEDED)[number]);
    setClient(existing.client_id ? { id: existing.client_id, name: existing.client_name ?? 'Client' } : null);
    void getDb()
      .then((db) => db.getAllAsync<{ staff_id: string }>(`SELECT staff_id FROM event_staff WHERE event_id = ? AND deleted_at IS NULL`, existing.id))
      .then((rows) => setInvited(rows.map((r) => r.staff_id)));
  }, [existing?.id]);

  const endError = time && endTime && endTime <= time ? 'Ends before it starts' : null;
  const ok = title.trim().length > 0 && !endError && (type !== 'MEETING' || room !== 'Other' || location.trim().length > 0);
  const where = type === 'MEETING' ? (room === 'Other' ? location.trim() : room) : location.trim();
  const save = async () => {
    if (!ok) return toast(endError ?? 'Add a title, and type the place if you chose Other.');
    const id = await saveRow('events', {
      ...(existing ? { id: existing.id } : {}),
      type,
      title: title.trim(),
      event_date: date,
      start_time: time || null,
      end_time: endTime || null,
      location: where || null,
      latitude: type === 'MEETING' ? null : (pin?.latitude ?? null),
      longitude: type === 'MEETING' ? null : (pin?.longitude ?? null),
      client_id: type !== 'MEETING' && mode === 'client' ? (client?.id ?? null) : null,
      goods_description: type === 'DELIVERY' ? goods.trim() || null : null,
      volunteers_needed: type === 'MEETING' ? 0 : Number(needed),
      status: existing?.status ?? 'PLANNED',
    });
    if (type !== 'DELIVERY') {
      const db = await getDb();
      const rows = await db.getAllAsync<{ id: string; staff_id: string }>(`SELECT id, staff_id FROM event_staff WHERE event_id = ? AND deleted_at IS NULL`, id);
      for (const r of rows) if (!invited.includes(r.staff_id)) await softDelete('event_staff', r.id);
      for (const s of invited) if (!rows.some((r) => r.staff_id === s)) await saveRow('event_staff', { event_id: id, staff_id: s });
    }
    toast(existing ? 'Saved' : `${TYPE_LABEL[type]} added`);
    router.back();
  };
  const cancel = async () => {
    if (existing) await saveRow('events', { id: existing.id, status: 'CANCELLED' });
    setCancelling(false);
    router.back();
  };

  return (
    <Screen footer={<Button label="Save" onPress={save} disabled={!ok} />}>
      <AppHeader action="Back" />
      <Title>{existing ? existing.title : `New ${TYPE_LABEL[type].toLowerCase()}`}</Title>
      <ChipSelect options={TYPES} value={type} onChange={setType} labels={TYPE_LABEL} />
      <TextField label="Title" value={title} onChangeText={setTitle} placeholder={type === 'DELIVERY' ? 'Food hamper' : type === 'MEETING' ? 'Case review' : 'Food drive'} />
      <DateField label="Date" value={date} onChange={setDate} />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <TimeField label="Start time" value={time} onChange={(t) => (setTime(t), !endTime && t && setEndTime(addMinutes(t, 60)))} />
        <TimeField label="End time" value={endTime} onChange={setEndTime} start={time ? addMinutes(time, 60) : undefined} error={endError} />
      </View>
      {type === 'MEETING' ? (
        <>
          <RadioList label="Where" options={ROOMS} value={room} onChange={setRoom} />
          {room === 'Other' && <TextField label="Type the place" value={location} onChangeText={setLocation} placeholder="Learning Hub, client's home…" />}
        </>
      ) : (
        <EventPlace mode={mode} onMode={setMode} client={client} onPickClient={() => setPicking(true)} address={location} onAddress={setLocation} pin={pin} onPin={setPin} />
      )}
      {type === 'DELIVERY' && <TextField label="What goes out" value={goods} onChangeText={setGoods} placeholder="10 bags of rice" />}
      {type !== 'MEETING' && (
        <>
          <Heading>Volunteers needed</Heading>
          <ChipSelect options={NEEDED} value={needed} onChange={setNeeded} />
          <Helper>The schedule shows it green once this many volunteers say yes, red until then.</Helper>
        </>
      )}
      {type !== 'DELIVERY' && (
        <>
          <Heading>Staff invited</Heading>
          <ChipSelect
            options={staffList.map((s) => s.id)}
            value={invited}
            onChange={(sid) => setInvited((cur) => (cur.includes(sid) ? cur.filter((x) => x !== sid) : [...cur, sid]))}
            labels={Object.fromEntries(staffList.map((s) => [s.id, s.name]))}
          />
          <Helper>Invited caseworkers see it on their phone after sync.</Helper>
        </>
      )}
      {existing ? <PhotoStrip eventId={existing.id} /> : <Helper>Save first, then open it again to add photos.</Helper>}
      {existing && existing.status !== 'CANCELLED' && <Button label={`Cancel this ${TYPE_LABEL[type].toLowerCase()}`} variant="secondary" onPress={() => setCancelling(true)} />}
      <ClientPicker visible={picking} onClose={() => setPicking(false)} onPick={(c) => {
          setClient({ id: c.id, name: c.full_name });
          setMode('client');
          setLocation(fullAddress(c) ?? '');
          if (c.latitude != null && c.longitude != null) setPin({ latitude: c.latitude, longitude: c.longitude });
          setPicking(false);
        }} />
      <ConfirmDialog
        visible={cancelling}
        title={`Cancel this ${TYPE_LABEL[type].toLowerCase()}?`}
        message="It comes off the schedule. Volunteers who said yes are not told automatically, so call them."
        confirmLabel="Cancel it"
        cancelLabel="Keep it"
        destructive
        onCancel={() => setCancelling(false)}
        onConfirm={cancel}
      />
    </Screen>
  );
}
