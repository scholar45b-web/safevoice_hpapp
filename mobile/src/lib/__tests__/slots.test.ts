import { describe, expect, it } from '@jest/globals';
import { dayRows, dayToneFor, slotStart } from '../slots';

describe('slots', () => {
  it('colours a day by how many visits it has', () => {
    expect(dayToneFor(0)).toBe('free');
    expect(dayToneFor(2)).toBe('some');
    expect(dayToneFor(3)).toBe('full');
    expect(dayToneFor(6)).toBe('full');
  });
  it('reads the start of a slot', () => {
    expect(slotStart('14:00 - 15:00')).toBe('14:00');
    expect(slotStart(null)).toBe('');
  });
  it('fills the free slots around the booked visits, in time order', () => {
    const rows = dayRows([{ time_slot: '10:00 - 11:00', id: 'b' }, { time_slot: '09:00 - 10:00', id: 'a' }]);
    expect(rows.map((r) => `${r.kind}:${r.time}`)).toEqual([
      'visit:09:00', 'visit:10:00', 'free:11:00', 'free:14:00', 'free:15:00', 'free:16:00',
    ]);
  });
  it('keeps a visit at an unusual time', () => {
    const rows = dayRows([{ time_slot: '12:30 - 13:00' }]);
    expect(rows).toHaveLength(7);
    expect(rows[3]).toMatchObject({ kind: 'visit', time: '12:30' });
  });
});
