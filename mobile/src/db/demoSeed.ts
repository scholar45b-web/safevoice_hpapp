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

/** The office admin from the server seed, for trying the admin screens with no server. */
export const DEMO_ADMIN = {
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Mary Ting',
  role: 'ADMIN' as const,
  area: null,
  branch: 'Hope Place Kuching',
  phone: '+60 12-555 0202',
  staff_no: 'AD-0007',
  email: 'mary@hopeplace.test',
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
      ['00000000-0000-4000-8000-000000000002', 'Akosua Boateng', 'CASEWORKER', 'Kota Samarahan', 'Hope Place Kuching', '+60 12-555 0101', 'SW-0431'],
      [DEMO_ADMIN.id, DEMO_ADMIN.name, 'ADMIN', null, DEMO_ADMIN.branch, DEMO_ADMIN.phone, DEMO_ADMIN.staff_no],
    ];
    const emails = ['nia@hopeplace.test', 'akosua@hopeplace.test', DEMO_ADMIN.email];
    for (const [i, s] of staff.entries()) {
      await db.runAsync(`INSERT OR IGNORE INTO staff (id, name, role, area, branch, phone, staff_no, email, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`, [...s, emails[i]]);
    }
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
    await seedAdminDemo(db, now);
  });
  emitDataChanged();
}

type Db = Awaited<ReturnType<typeof getDb>>;

/** Same admin sample as the server seed: two reports to review, today's gifts, volunteers and the calendar. */
async function seedAdminDemo(db: Db, now: string): Promise<void> {
  const nia = DEMO_STAFF.id;
  const amara = '10000000-0000-4000-8000-000000000014';
  const nur = '10000000-0000-4000-8000-000000000016';
  const sync = [now, now, 1] as const;
  const reports = [
    ['50000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000011', dayOffset(-30),
      'Amara lives with her two children in a rented room. The family asked for help after her hours at work were cut.',
      'She said she wants Kofi and Efua to stay in school and does not want to move again.',
      'The room is clean but the roof leaks. Food for about one week was in the house.',
      'Strong bond with the children and a steady neighbour. Main risk: rent arrears and school fees.',
      'Nia to call the school about a fee waiver by next Friday\nRefer Amara to the food aid list this month'],
    ['50000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000010', dayOffset(-60),
      'First visit after a referral from the clinic.', 'Amara asked for help with groceries.',
      'Two children at home, both in primary school.', 'Needs follow-up within one month.', 'Book a follow-up visit'],
  ];
  for (const [id, visitId, date, background, wishes, facts, analysis, steps] of reports) {
    await db.runAsync(
      `INSERT OR IGNORE INTO reports (id, visit_id, client_id, staff_id, report_date, worker_agency, purpose_sources, background,
         wishes_feelings, facts_observations, analysis, next_steps, status, sent_at, created_at, updated_at, synced)
       VALUES (?, ?, ?, ?, ?, 'Nia Adu, Case Worker, Hope Place Kuching', 'Home visit; recorded interview.', ?, ?, ?, ?, ?, 'SENT', ?, ?, ?, ?)`,
      [id, visitId, amara, nia, date, background, wishes, facts, analysis, steps, now, ...sync],
    );
  }
  const donors = [
    ['60000000-0000-4000-8000-000000000001', 'Lim Hardware Sdn Bhd', 'COMPANY'],
    ['60000000-0000-4000-8000-000000000002', "St Joseph's Parish", 'GROUP'],
    ['60000000-0000-4000-8000-000000000003', 'Grace Lim', 'PERSON'],
  ];
  for (const d of donors) await db.runAsync(`INSERT OR IGNORE INTO donors (id, name, kind, created_at, updated_at, synced) VALUES (?, ?, ?, ?, ?, ?)`, [...d, ...sync]);
  const t = todayKey();
  const gifts: (string | number | null)[][] = [
    ['61000000-0000-4000-8000-000000000001', donors[0][0], donors[0][1], t, 'MONEY', 500, 'BANK_TRANSFER', 'Food aid', null],
    ['61000000-0000-4000-8000-000000000002', donors[1][0], donors[1][1], t, 'MONEY', 600, 'ONLINE', 'School fees', null],
    ['61000000-0000-4000-8000-000000000003', null, 'Walk-in donor', t, 'MONEY', 50, 'CASH', null, null],
    ['61000000-0000-4000-8000-000000000004', donors[2][0], donors[2][1], t, 'MONEY', 100, 'ONLINE', null, null],
    ['61000000-0000-4000-8000-000000000005', null, 'Ah Seng', t, 'GOODS', null, 'IN_KIND', 'Food aid', '10 bags of rice'],
    ['61000000-0000-4000-8000-000000000006', donors[0][0], donors[0][1], dayOffset(-1), 'MONEY', 300, 'BANK_TRANSFER', 'Food aid', null],
  ];
  for (const g of gifts) {
    await db.runAsync(
      `INSERT OR IGNORE INTO donations (id, donor_id, donor_name, received_on, type, amount, method, purpose, goods_description, created_at, updated_at, synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...g, ...sync],
    );
  }
  const vols: (string | number | null)[][] = [
    ['62000000-0000-4000-8000-000000000001', 'Ali Hassan', '+60 13-000 0101', 'Riverside', 1, 'SAT,SUN'],
    ['62000000-0000-4000-8000-000000000002', 'Grace Lim', '+60 13-000 0102', 'Kuching', 1, 'SAT'],
    ['62000000-0000-4000-8000-000000000003', 'Daniel Sim', '+60 13-000 0103', 'Petra Jaya', 0, null],
    ['62000000-0000-4000-8000-000000000004', 'Faridah Rahman', '+60 13-000 0104', 'Kota Samarahan', 1, 'SAT,SUN'],
  ];
  for (const v of vols) {
    await db.runAsync(`INSERT OR IGNORE INTO volunteers (id, name, phone, area, has_vehicle, available_days, created_at, updated_at, synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [...v, ...sync]);
  }
  const events: (string | number | null)[][] = [
    ['63000000-0000-4000-8000-000000000001', 'DELIVERY', 'Food hamper', dayOffset(1), '10:00', amara, 'Riverside · Household 014', 'Food hamper for 3', 1],
    ['63000000-0000-4000-8000-000000000002', 'DELIVERY', 'School supplies', dayOffset(1), '14:00', nur, 'Riverside · Household 016', 'Bags, books and shoes', 1],
    ['63000000-0000-4000-8000-000000000003', 'DELIVERY', 'Rice bags', dayOffset(1), '16:00', null, 'Kota Samarahan longhouse', '10 bags of rice', 2],
    ['63000000-0000-4000-8000-000000000004', 'MEETING', 'Case review with caseworkers', t, '15:00', null, 'Hope Place office', null, 0],
    ['63000000-0000-4000-8000-000000000005', 'EVENT', 'Food drive at Hope Place', dayOffset(3), '09:00', null, 'Hope Place hall', null, 4],
  ];
  for (const e of events) {
    await db.runAsync(
      `INSERT OR IGNORE INTO events (id, type, title, event_date, start_time, client_id, location, goods_description, volunteers_needed, created_at, updated_at, synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...e, ...sync],
    );
  }
  const help = [
    ['64000000-0000-4000-8000-000000000001', events[0][0], vols[0][0], 'CONFIRMED'],
    ['64000000-0000-4000-8000-000000000002', events[2][0], vols[3][0], 'CONFIRMED'],
    ['64000000-0000-4000-8000-000000000003', events[2][0], vols[1][0], 'CONFIRMED'],
    ['64000000-0000-4000-8000-000000000004', events[4][0], vols[1][0], 'CONFIRMED'],
    ['64000000-0000-4000-8000-000000000005', events[1][0], vols[2][0], 'DECLINED'],
  ];
  for (const h of help) {
    await db.runAsync(`INSERT OR IGNORE INTO event_volunteers (id, event_id, volunteer_id, status, created_at, updated_at, synced) VALUES (?, ?, ?, ?, ?, ?, ?)`, [...h, ...sync]);
  }
  for (const [n, staffId] of [[1, nia], [2, '00000000-0000-4000-8000-000000000002']] as const) {
    await db.runAsync(`INSERT OR IGNORE INTO event_staff (id, event_id, staff_id, created_at, updated_at, synced) VALUES (?, ?, ?, ?, ?, ?)`, [
      `65000000-0000-4000-8000-00000000000${n}`, events[3][0], staffId, ...sync,
    ]);
  }
}
