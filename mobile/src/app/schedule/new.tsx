import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import {
  AppHeader,
  Button,
  Checkbox,
  Expandable,
  ChipSelect,
  ClientPicker,
  Heading,
  Helper,
  MonthCalendar,
  Screen,
  Subtitle,
  TextField,
  Title,
  useToast,
} from '@/components';
import { getClient, getVisit, listStaff, saveRow } from '@/db/repo';
import type { Client } from '@/db/types';
import { longDate, shortDate, todayKey } from '@/lib/dates';
import { emptyAddressDetails, type AddressDetailValues } from '@/features/clients/AddressDetails';
import { visitPlaceText } from '@/features/schedule/visitPlace';
import { VisitPlaceFields } from '@/features/schedule/VisitPlaceFields';
import { pinOf, type Pin } from '@/lib/maps';
import { SLOTS } from '@/lib/slots';
import { SlotWheels } from '@/features/schedule/SlotWheels';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';


interface Slot {
  client: Client | null;
  time: string;
}

/**
 * Wireframes p18 (Visit Scheduler) and p24 (time matcher): one address, several clients with their own time slots,
 * so a caseworker plans one trip for nearby households. Also handles rescheduling (Task 3 fix).
 */
export default function ScheduleVisit() {
  const { staff } = useAuth();
  const toast = useToast();
  const params = useLocalSearchParams<{ clientId?: string; visitId?: string; date?: string; time?: string }>();
  const rescheduling = !!params.visitId;

  const [date, setDate] = useState(params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : todayKey());
  const [showCal, setShowCal] = useState(false);
  const [address, setAddress] = useState('');
  const [pin, setPin] = useState<Pin | null>(null);
  const [details, setDetails] = useState<AddressDetailValues>(emptyAddressDetails);
  const startTime = params.time && (SLOTS as readonly string[]).includes(params.time) ? params.time : '10:00 - 11:00';
  const [slots, setSlots] = useState<Slot[]>([{ client: null, time: startTime }]);
  const [pickerFor, setPickerFor] = useState<number | null>(null);
  const [workerId, setWorkerId] = useState<string | null>(staff?.id ?? null);
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const { data: staffList = [] } = useQuery(listStaff, []);
  // Only an admin assigns visits to others; a caseworker always books as themselves.
  const isAdmin = staff?.role === 'ADMIN';
  useEffect(() => {
    if (!isAdmin && !rescheduling && staff) setWorkerId(staff.id);
  }, [isAdmin, rescheduling, staff?.id]);

  useEffect(() => {
    (async () => {
      if (params.visitId) {
        const v = await getVisit(params.visitId);
        const c = v && (await getClient(v.client_id));
        if (v && c) {
          setSlots([{ client: c, time: v.time_slot ?? '10:00 - 11:00' }]);
          setAddress(v.address ?? c.address ?? '');
          setWorkerId(v.staff_id);
        }
      } else if (params.clientId) {
        const c = await getClient(params.clientId);
        if (c) {
          setSlots([{ client: c, time: startTime }]);
          setAddress(c.address ?? '');
          setPin(pinOf(c));
          const d = { building: c.address_building ?? '', unit: c.address_unit ?? '', note: c.address_note ?? '', label: c.address_label ?? '' };
          setDetails(d);
        }
      }
    })();
  }, [params.visitId, params.clientId]);

  // Coordinates stand in for an address the place doesn't have; with both, they ride along for directions.
  const place = visitPlaceText(address, pin, details);
  const ready = slots.every((s) => s.client && s.time.trim()) && confirmed && !!place;
  const worker = staffList.find((s) => s.id === workerId);

  const save = async () => {
    setSaving(true);
    try {
      for (const s of slots) {
        await saveRow('visits', {
          ...(rescheduling ? { id: params.visitId } : {}),
          client_id: s.client!.id,
          staff_id: workerId,
          visit_date: date,
          time_slot: s.time.trim(),
          address: place,
          type: rescheduling ? 'FOLLOW_UP' : 'INITIAL',
          status: 'CONFIRMED',
          phone_confirmed: 1,
        });
      }
      toast(rescheduling ? 'Visit rescheduled' : slots.length > 1 ? `${slots.length} visits booked` : 'Visit booked');
      router.dismissTo('/schedule');
    } finally {
      setSaving(false);
    }
  };

  const [timeOpen, setTimeOpen] = useState<number | null>(null);
  const update = (i: number, patch: Partial<Slot>) => setSlots(slots.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  return (
    <Screen
     
      footer={
        <>
          <Helper style={{ textAlign: 'center' }}>
            Home visit · {shortDate(date)}
            {slots.length === 1 ? `, ${slots[0].time}` : ` · ${slots.length} clients`}
          </Helper>
          <Button label={rescheduling ? 'Confirm New Time' : 'Confirm Visit'} onPress={save} disabled={!ready} loading={saving} />
        </>
      }
    >
      <AppHeader action="Back" />
      <Title>{rescheduling ? 'Reschedule Visit' : 'Visit Scheduler'}</Title>
      <Subtitle>{rescheduling ? 'Pick a new date and time.' : 'Arrange a home visit. Add nearby clients to plan one trip.'}</Subtitle>

      <Text style={styles.label}>Visit date</Text>
      <Pressable style={styles.field} onPress={() => setShowCal(!showCal)} accessibilityRole="button" accessibilityLabel={`Visit date ${longDate(date)}`}>
        <Text style={styles.fieldText}>{longDate(date)}</Text>
      </Pressable>
      {showCal && (
        <MonthCalendar
          selected={date}
          onSelect={(k) => {
            setDate(k);
            setShowCal(false);
          }}
        />
      )}

      <VisitPlaceFields address={address} onAddress={setAddress} pin={pin} onPin={setPin} details={details} onDetails={setDetails} />

      {slots.map((s, i) => (
        <View key={i} style={styles.slot}>
          <Pressable onPress={() => !rescheduling && setPickerFor(i)} accessibilityRole="button" style={styles.clientRow}>
            <Text style={styles.clientName}>{s.client ? `${s.client.full_name} · ${s.client.client_no ?? 'Pending ID'}` : 'Choose client ›'}</Text>
            {slots.length > 1 && (
              <Pressable onPress={() => setSlots(slots.filter((_, j) => j !== i))} accessibilityLabel="Remove client" hitSlop={10}>
                <Text style={styles.remove}>✕</Text>
              </Pressable>
            )}
          </Pressable>
          <Expandable label="Visit time" value={s.time || 'Not set yet'} open={timeOpen === i} onToggle={(o) => setTimeOpen(o ? i : null)}>
            <ChipSelect
              options={SLOTS}
              value={s.time as (typeof SLOTS)[number]}
              onChange={(t) => {
                update(i, { time: t });
                setTimeOpen(null);
              }}
            />
            <SlotWheels value={s.time} onChange={(t) => update(i, { time: t })} />
          </Expandable>
        </View>
      ))}
      {!rescheduling && <Button label="+ Add another client at this address" variant="soft" onPress={() => setSlots([...slots, { client: null, time: '14:00 - 15:00' }])} />}

      <Heading>Social worker</Heading>
      {isAdmin && (
        <ChipSelect
          options={staffList.filter((s) => s.role !== 'ADMIN').map((s) => s.id)}
          value={workerId}
          onChange={setWorkerId}
          labels={Object.fromEntries(staffList.map((s) => [s.id, s.name]))}
        />
      )}
      {worker && <Helper style={{ marginTop: isAdmin ? -space.sm : 0, marginBottom: space.md }}>{worker.name} · {worker.branch ?? 'Hope Place'}</Helper>}

      <Heading>Confirmation</Heading>
      <Checkbox checked={confirmed} onChange={setConfirmed} label="Client confirmed the address, date and time by phone." />

      <ClientPicker visible={pickerFor !== null} onClose={() => setPickerFor(null)} onPick={(c) => {
          if (pickerFor === null) return;
          if (slots.some((x, j) => j !== pickerFor && x.client?.id === c.id)) return toast(`${c.full_name} is already in this booking`);
          update(pickerFor, { client: c });
        }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: font.medium, fontSize: fs(13), color: color.text, marginBottom: 6 },
  field: { minHeight: 52, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, justifyContent: 'center', paddingHorizontal: space.lg, marginBottom: space.lg },
  fieldText: { fontFamily: font.regular, fontSize: fs(16), color: color.text },
  slot: { borderTopWidth: 1, borderTopColor: color.divider, paddingTop: space.md, marginBottom: space.sm },
  clientRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, marginBottom: space.sm },
  clientName: { fontFamily: font.semibold, fontSize: fs(18), color: color.text, flex: 1 },
  remove: { fontSize: fs(18), color: color.danger, paddingHorizontal: space.sm },
});
