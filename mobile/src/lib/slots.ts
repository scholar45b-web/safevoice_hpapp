import type { DayTone } from '@/theme/tokens';

/** The six home-visit slots in a caseworker's day. */
export const SLOTS = ['09:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00', '14:00 - 15:00', '15:00 - 16:00', '16:00 - 17:00'] as const;
export const SLOTS_PER_DAY = SLOTS.length;

/** A day with this many visits shows red on the calendar, as a warning that it's a heavy day. */
export const BUSY_AT = 3;

export function dayToneFor(count: number): DayTone {
  if (count >= BUSY_AT) return 'full';
  return count > 0 ? 'some' : 'free';
}

/** "09:00 - 10:00" -> ["09:00", "10:00"]; a single time gives an empty end. */
export function splitSlot(slot: string | null | undefined): [string, string] {
  const [a = '', b = ''] = (slot ?? '').split('-').map((x) => x.trim());
  const ok = (t: string) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : '');
  return [ok(a), ok(b)];
}
/** ["09:00", "10:00"] -> "09:00 - 10:00" */
export const joinSlot = (start: string, end: string) => (start && end ? `${start} - ${end}` : start);

/** "09:00 - 10:00" -> "09:00" */
export const slotStart = (slot: string | null | undefined) => (slot ?? '').split('-')[0].trim();

export type DayRow<V> = { kind: 'visit'; time: string; visit: V } | { kind: 'free'; time: string; slot: string };

/**
 * The selected day as one list: every booked visit, and each standard slot nobody has booked yet.
 * Visits at a time outside the six slots still show, in time order.
 */
export function dayRows<V extends { time_slot: string | null }>(visits: V[]): DayRow<V>[] {
  const taken = new Set(visits.map((v) => slotStart(v.time_slot)));
  const rows: DayRow<V>[] = visits.map((v) => ({ kind: 'visit', time: slotStart(v.time_slot) || 'Any time', visit: v }));
  for (const slot of SLOTS) if (!taken.has(slotStart(slot))) rows.push({ kind: 'free', time: slotStart(slot), slot });
  return rows.sort((a, b) => a.time.localeCompare(b.time));
}
