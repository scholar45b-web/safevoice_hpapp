import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppHeader, Button, ChipSelect, ClientPicker, ConfirmDialog, Heading, Helper, ListRow, Screen, TextField, Title, useToast } from '@/components';
import { getEvent } from '@/db/adminRepo';
import { PhotoStrip } from '@/features/admin/PhotoStrip';
import { getDb } from '@/db/database';
import { listStaff, saveRow, softDelete } from '@/db/repo';
import type { EventType } from '@/db/types';
import { todayKey } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';

const TYPES: EventType[] = ['MEETING', 'EVENT', 'DELIVERY'];
const TYPE_LABEL = { MEETING: 'Meeting', EVENT: 'Event', DELIVERY: 'Delivery' } as const;
const NEEDED = ['0', '1', '2', '3', '4', '6'] as const;
const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s.trim());
const validTime = (s: string) => !s.trim() || /^([01]\d|2[0-3]):[0-5]\d$/.test(s.trim());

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
  const [location, setLocation] = useState('');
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
    setLocation(existing.location ?? '');
    setGoods(existing.goods_description ?? '');
    setNeeded((NEEDED.find((n) => Number(n) === existing.volunteers_needed) ?? '1') as (typeof NEEDED)[number]);
    setClient(existing.client_id ? { id: existing.client_id, name: existing.client_name ?? 'Client' } : null);
    void getDb()
      .then((db) => db.getAllAsync<{ staff_id: string }>(`SELECT staff_id FROM event_staff WHERE event_id = ? AND deleted_at IS NULL`, existing.id))
      .then((rows) => setInvited(rows.map((r) => r.staff_id)));
  }, [existing?.id]);

  const ok = title.trim().length > 0 && validDate(date) && validTime(time);
  const save = async () => {
    if (!ok) return toast('Add a title, and write the date as 2026-12-19 and the time as 14:00.');
    const id = await saveRow('events', {
      ...(existing ? { id: existing.id } : {}),
      type,
      title: title.trim(),
      event_date: date.trim(),
      start_time: time.trim() || null,
      location: location.trim() || null,
      client_id: type === 'DELIVERY' ? (client?.id ?? null) : null,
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
      <TextField label="Date" helper="Year-month-day, for example 2026-12-19" value={date} onChangeText={setDate} keyboardType="numbers-and-punctuation" />
      <TextField label="Start time (optional)" helper="24-hour, for example 14:00" value={time} onChangeText={setTime} keyboardType="numbers-and-punctuation" />
      <TextField label="Where" value={location} onChangeText={setLocation} placeholder="Address or place" />
      {type === 'DELIVERY' && (
        <>
          <ListRow icon="👤" title={client ? client.name : 'Deliver to a client (optional)'} subtitle={client ? 'Tap to change' : 'Pick from the client database'} onPress={() => setPicking(true)} />
          <TextField label="What goes out" value={goods} onChangeText={setGoods} placeholder="10 bags of rice" />
        </>
      )}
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
      <ClientPicker visible={picking} onClose={() => setPicking(false)} onPick={(c) => (setClient({ id: c.id, name: c.full_name }), setPicking(false))} />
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
