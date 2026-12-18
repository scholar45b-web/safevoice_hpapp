import { getDb } from './database';
import { emitDataChanged } from './events';
import { todayKey, toDateKey } from '@/lib/dates';

/** Same people and IDs as the server seed, for trying the app with no server. Never real client data. */
export const DEMO_STAFF = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Nia Adu',
  role: 'CASEWORKER' as const,
  area: 'Riverside',
  branch: 'Hope Place Kuching',
  phone: '+60 12-345 6789',
  staff_no: 'SW-0427',
  email: 'nia@hopeplace.test',
};

function dayOffset(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toDateKey(d);
}

export async function seedDemoData(): Promise<void> {
  const db = await getDb();
  const existing = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM clients`);
  if (existing?.n) return;
  const now = new Date().toISOString();
  const t = todayKey();
  await db.withTransactionAsync(async () => {
    const staff = [
      [DEMO_STAFF.id, 'Nia Adu', 'CASEWORKER', 'Riverside', 'Hope Place Kuching', '+60 12-345 6789', 'SW-0427'],
      ['00000000-0000-4000-8000-000000000002', 'Akosua Boateng', 'CASEWORKER', 'Kota Samarahan', 'Hope Place Kuching', null, 'SW-0431'],
    ];
    for (const s of staff) await db.runAsync(`INSERT OR IGNORE INTO staff (id, name, role, area, branch, phone, staff_no) VALUES (?, ?, ?, ?, ?, ?, ?)`, s);
    const clients = [
      ['10000000-0000-4000-8000-000000000014', 'SV-0014', 'Amara Mensah', '850101135012', 'Riverside · Household 014', 'Riverside', '["Low Income Family"]', 'ACTIVE'],
      ['10000000-0000-4000-8000-000000000015', 'SV-0015', 'Eric Chua', '900202135033', 'Riverside · Household 015', 'Riverside', '["Special Needs"]', 'ACTIVE'],
      ['10000000-0000-4000-8000-000000000016', 'SV-0016', 'Nur Mazlina', '780303135044', 'Riverside · Household 016', 'Riverside', '["Mental Disability","Single Parent"]', 'REVIEW_DUE'],
      ['10000000-0000-4000-8000-000000000042', 'SV-0042', 'Najla', '010404135055', 'Kota Samarahan', 'Kota Samarahan', '["Low Income Family"]', 'PENDING'],
      ['10000000-0000-4000-8000-000000000043', 'SV-0043', 'Miwa', '020505135066', 'Kota Samarahan', 'Kota Samarahan', '["Elderly"]', 'PENDING'],
    ];
    for (const [id, no, name, ic, address, area, tags, status] of clients) {
      await db.runAsync(
        `INSERT OR IGNORE INTO clients (id, client_no, full_name, ic_no, address, area, tags, case_status, phone, created_at, updated_at, synced)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        // Made-up demo numbers, so the call button can be tried. The dialer opens; nothing is called.
        [id, no, name, ic, address, area, tags, status, `+60 12-000 ${no.slice(-4)}`, now, now],
      );
    }
    await db.runAsync(
      `INSERT OR IGNORE INTO family_members (id, client_id, name, ic_no, relationship, created_at, updated_at, synced) VALUES
       ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000014', 'Kofi Mensah', '120606135077', 'Son', ?, ?, 1),
       ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000014', 'Efua Mensah', '150707135088', 'Daughter', ?, ?, 1)`,
      [now, now, now, now],
    );
    const visits = [
      ['30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000014', DEMO_STAFF.id, t, '09:00 - 12:00', 'Riverside · Household 014', 'FOLLOW_UP', 'CONFIRMED'],
      ['30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000015', DEMO_STAFF.id, t, '14:00 - 17:00', 'Riverside · Household 015', 'INITIAL', 'PLANNED'],
      ['30000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000014', DEMO_STAFF.id, dayOffset(-60), '10:00 - 11:00', 'Riverside · Household 014', 'INITIAL', 'DONE'],
      ['30000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000014', DEMO_STAFF.id, dayOffset(-30), '10:00 - 11:00', 'Riverside · Household 014', 'FOLLOW_UP', 'DONE'],
    ];
    for (const v of visits) {
      await db.runAsync(
        `INSERT OR IGNORE INTO visits (id, client_id, staff_id, visit_date, time_slot, address, type, status, phone_confirmed, created_at, updated_at, synced)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 1)`,
        [...v, now, now],
      );
    }
    await db.runAsync(
      `INSERT OR IGNORE INTO recordings (id, visit_id, duration_s, created_at, updated_at, synced, uploaded) VALUES
       ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000010', 2439, ?, ?, 1, 1),
       ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000011', 1950, ?, ?, 1, 1)`,
      [now, now, now, now],
    );
  });
  emitDataChanged();
}
