import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeDb, db } from './lib/db.js';
import { migrate } from './migrate.js';

/** Demo data from the Task 3 wireframes. Fixed IDs make this safe to run more than once. No real client data. */
const ids = {
  nia: '00000000-0000-4000-8000-000000000001',
  akosua: '00000000-0000-4000-8000-000000000002',
  mary: '00000000-0000-4000-8000-000000000003',
  amara: '10000000-0000-4000-8000-000000000014',
  eric: '10000000-0000-4000-8000-000000000015',
  nur: '10000000-0000-4000-8000-000000000016',
  najla: '10000000-0000-4000-8000-000000000042',
  miwa: '10000000-0000-4000-8000-000000000043',
};

function today(offsetDays = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export async function seed(): Promise<void> {
  await migrate();
  const hash = await bcrypt.hash('demo1234', 10);
  const staff = [
    [ids.nia, 'Nia Adu', 'nia@hopeplace.test', 'CASEWORKER', 'Riverside', 'SW-0427', '+60 12-345 6789'],
    [ids.akosua, 'Akosua Boateng', 'akosua@hopeplace.test', 'CASEWORKER', 'Kota Samarahan', 'SW-0431', '+60 12-555 0101'],
    [ids.mary, 'Mary Ting', 'mary@hopeplace.test', 'ADMIN', null, 'AD-0007', '+60 12-555 0202'],
  ];
  for (const [id, name, email, role, area, staffNo, phone] of staff) {
    await db().query(
      `INSERT INTO staff (id, name, email, password_hash, role, area, branch, staff_no, phone)
       VALUES (?, ?, ?, ?, ?, ?, 'Hope Place Kuching', ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role), area = VALUES(area)`,
      [id, name, email, hash, role, area, staffNo, phone],
    );
  }

  const now = new Date().toISOString().slice(0, 23).replace('T', ' ');
  const clients = [
    [ids.amara, 'SV-0014', 'Amara Mensah', '850101135012', '+60 11-2000 0014', 'Riverside · Household 014', 'Riverside', ['Low Income Family'], 'ACTIVE'],
    [ids.eric, 'SV-0015', 'Eric Chua', '900202135033', '+60 11-2000 0015', 'Riverside · Household 015', 'Riverside', ['Special Needs'], 'ACTIVE'],
    [ids.nur, 'SV-0016', 'Nur Mazlina', '780303135044', '+60 11-2000 0016', 'Riverside · Household 016', 'Riverside', ['Mental Disability', 'Single Parent'], 'REVIEW_DUE'],
    [ids.najla, 'SV-0042', 'Najla', '010404135055', '+60 11-2000 0042', 'Kota Samarahan', 'Kota Samarahan', ['Low Income Family'], 'PENDING'],
    [ids.miwa, 'SV-0043', 'Miwa', '020505135066', '+60 11-2000 0043', 'Kota Samarahan', 'Kota Samarahan', ['Elderly'], 'PENDING'],
  ] as const;
  for (const [id, no, name, ic, phone, address, area, tags, status] of clients) {
    await db().query(
      `INSERT INTO clients (id, client_no, full_name, ic_no, phone, address, area, tags, case_status, created_at, updated_at, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE full_name = VALUES(full_name)`,
      [id, no, name, ic, phone, address, area, JSON.stringify(tags), status, now, now, ids.mary, ids.mary],
    );
  }
  await db().query(`INSERT INTO sequences (name, value) VALUES ('client_no', 43) ON DUPLICATE KEY UPDATE value = GREATEST(value, 43)`);

  await db().query(
    `INSERT IGNORE INTO family_members (id, client_id, name, ic_no, relationship, created_at, updated_at, created_by, updated_by)
     VALUES ('20000000-0000-4000-8000-000000000001', ?, 'Kofi Mensah', '120606135077', 'Son', ?, ?, ?, ?),
            ('20000000-0000-4000-8000-000000000002', ?, 'Efua Mensah', '150707135088', 'Daughter', ?, ?, ?, ?)`,
    [ids.amara, now, now, ids.nia, ids.nia, ids.amara, now, now, ids.nia, ids.nia],
  );

  const visits = [
    ['30000000-0000-4000-8000-000000000001', ids.amara, ids.nia, today(), '09:00 - 12:00', 'Riverside · Household 014', 'FOLLOW_UP', 'CONFIRMED'],
    ['30000000-0000-4000-8000-000000000002', ids.eric, ids.nia, today(), '14:00 - 17:00', 'Riverside · Household 015', 'INITIAL', 'PLANNED'],
    ['30000000-0000-4000-8000-000000000003', ids.najla, ids.akosua, today(1), '10:00 - 11:00', 'Kota Samarahan', 'INITIAL', 'CONFIRMED'],
    ['30000000-0000-4000-8000-000000000004', ids.miwa, ids.akosua, today(1), '14:00 - 15:00', 'Kota Samarahan', 'INITIAL', 'CONFIRMED'],
    ['30000000-0000-4000-8000-000000000010', ids.amara, ids.nia, today(-60), '10:00 - 11:00', 'Riverside · Household 014', 'INITIAL', 'DONE'],
    ['30000000-0000-4000-8000-000000000011', ids.amara, ids.nia, today(-30), '10:00 - 11:00', 'Riverside · Household 014', 'FOLLOW_UP', 'DONE'],
  ];
  for (const [id, clientId, staffId, date, slot, address, type, status] of visits) {
    await db().query(
      `INSERT INTO visits (id, client_id, staff_id, visit_date, time_slot, address, type, status, phone_confirmed, created_at, updated_at, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE visit_date = VALUES(visit_date), status = VALUES(status)`,
      [id, clientId, staffId, date, slot, address, type, status, now, now, ids.mary, ids.mary],
    );
  }
  await db().query(
    `INSERT IGNORE INTO recordings (id, visit_id, duration_s, created_at, updated_at, created_by, updated_by)
     VALUES ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000010', 2439, ?, ?, ?, ?),
            ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000011', 1950, ?, ?, ?, ?)`,
    [now, now, ids.nia, ids.nia, now, now, ids.nia, ids.nia],
  );
  await seedAdminDemo(now);
}

/** Admin side demo (migration 005): two reports to review, today's donations, volunteers, and the admin calendar. */
async function seedAdminDemo(now: string): Promise<void> {
  const by = [now, now, ids.mary, ids.mary];
  const reports = [
    ['50000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000011', ids.amara, today(-30),
      'Amara lives with her two children in a rented room. The family asked for help after her hours at work were cut.',
      'She said she wants Kofi and Efua to stay in school and does not want to move again.',
      'The room is clean but the roof leaks. Food for about one week was in the house.',
      'Strong bond with the children and a steady neighbour. Main risk: rent arrears and school fees.',
      'Nia to call the school about a fee waiver by next Friday\nRefer Amara to the food aid list this month'],
    ['50000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000010', ids.amara, today(-60),
      'First visit after a referral from the clinic.',
      'Amara asked for help with groceries.',
      'Two children at home, both in primary school.',
      'Needs follow-up within one month.',
      'Book a follow-up visit'],
  ];
  for (const [id, visitId, clientId, date, background, wishes, facts, analysis, steps] of reports) {
    await db().query(
      `INSERT IGNORE INTO reports (id, visit_id, client_id, staff_id, report_date, worker_agency, purpose_sources, background, wishes_feelings,
         facts_observations, analysis, next_steps, status, sent_at, created_at, updated_at, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, 'Nia Adu, Case Worker, Hope Place Kuching', 'Home visit; recorded interview.', ?, ?, ?, ?, ?, 'SENT', ?, ?, ?, ?, ?)`,
      [id, visitId, clientId, ids.nia, date, background, wishes, facts, analysis, steps, now, now, now, ids.nia, ids.nia],
    );
  }

  const donors = [
    ['60000000-0000-4000-8000-000000000001', 'Lim Hardware Sdn Bhd', 'COMPANY'],
    ['60000000-0000-4000-8000-000000000002', "St Joseph's Parish", 'GROUP'],
    ['60000000-0000-4000-8000-000000000003', 'Grace Lim', 'PERSON'],
  ];
  for (const [id, name, kind] of donors) {
    await db().query(`INSERT IGNORE INTO donors (id, name, kind, created_at, updated_at, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)`, [id, name, kind, ...by]);
  }
  const donations = [
    ['61000000-0000-4000-8000-000000000001', donors[0][0], donors[0][1], today(), 'MONEY', 500, 'BANK_TRANSFER', 'Food aid', null],
    ['61000000-0000-4000-8000-000000000002', donors[1][0], donors[1][1], today(), 'MONEY', 600, 'ONLINE', 'School fees', null],
    ['61000000-0000-4000-8000-000000000003', null, 'Walk-in donor', today(), 'MONEY', 50, 'CASH', null, null],
    ['61000000-0000-4000-8000-000000000004', donors[2][0], donors[2][1], today(), 'MONEY', 100, 'ONLINE', null, null],
    ['61000000-0000-4000-8000-000000000005', null, 'Ah Seng', today(), 'GOODS', null, 'IN_KIND', 'Food aid', '10 bags of rice'],
    ['61000000-0000-4000-8000-000000000006', donors[0][0], donors[0][1], today(-1), 'MONEY', 300, 'BANK_TRANSFER', 'Food aid', null],
  ];
  for (const [id, donorId, donorName, day, type, amount, method, purpose, goods] of donations) {
    await db().query(
      `INSERT IGNORE INTO donations (id, donor_id, donor_name, received_on, type, amount, method, purpose, goods_description, created_at, updated_at, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, donorId, donorName, day, type, amount, method, purpose, goods, ...by],
    );
  }

  const volunteers = [
    ['62000000-0000-4000-8000-000000000001', 'Ali Hassan', '+60 13-000 0101', 'Riverside', 1, 'SAT,SUN'],
    ['62000000-0000-4000-8000-000000000002', 'Grace Lim', '+60 13-000 0102', 'Kuching', 1, 'SAT'],
    ['62000000-0000-4000-8000-000000000003', 'Daniel Sim', '+60 13-000 0103', 'Petra Jaya', 0, null],
    ['62000000-0000-4000-8000-000000000004', 'Faridah Rahman', '+60 13-000 0104', 'Kota Samarahan', 1, 'SAT,SUN'],
  ];
  for (const [id, name, phone, area, car, days] of volunteers) {
    await db().query(
      `INSERT IGNORE INTO volunteers (id, name, phone, area, has_vehicle, available_days, created_at, updated_at, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, phone, area, car, days, ...by],
    );
  }

  const events = [
    ['63000000-0000-4000-8000-000000000001', 'DELIVERY', 'Food hamper', today(1), '10:00', ids.amara, 'Riverside · Household 014', 'Food hamper for 3', 1],
    ['63000000-0000-4000-8000-000000000002', 'DELIVERY', 'School supplies', today(1), '14:00', ids.nur, 'Riverside · Household 016', 'Bags, books and shoes', 1],
    ['63000000-0000-4000-8000-000000000003', 'DELIVERY', 'Rice bags', today(1), '16:00', null, 'Kota Samarahan longhouse', '10 bags of rice', 2],
    ['63000000-0000-4000-8000-000000000004', 'MEETING', 'Case review with caseworkers', today(), '15:00', null, 'Hope Place office', null, 0],
    ['63000000-0000-4000-8000-000000000005', 'EVENT', 'Food drive at Hope Place', today(3), '09:00', null, 'Hope Place hall', null, 4],
  ];
  for (const [id, type, title, date, time, clientId, location, goods, needed] of events) {
    await db().query(
      `INSERT IGNORE INTO events (id, type, title, event_date, start_time, client_id, location, goods_description, volunteers_needed, created_at, updated_at, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, type, title, date, time, clientId, location, goods, needed, ...by],
    );
  }
  const helpers = [
    ['64000000-0000-4000-8000-000000000001', events[0][0], volunteers[0][0], 'CONFIRMED'],
    ['64000000-0000-4000-8000-000000000002', events[2][0], volunteers[3][0], 'CONFIRMED'],
    ['64000000-0000-4000-8000-000000000003', events[2][0], volunteers[1][0], 'CONFIRMED'],
    ['64000000-0000-4000-8000-000000000004', events[4][0], volunteers[1][0], 'CONFIRMED'],
    ['64000000-0000-4000-8000-000000000005', events[1][0], volunteers[2][0], 'DECLINED'],
  ];
  for (const [id, eventId, volunteerId, status] of helpers) {
    await db().query(
      `INSERT IGNORE INTO event_volunteers (id, event_id, volunteer_id, status, created_at, updated_at, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, eventId, volunteerId, status, ...by],
    );
  }
  for (const [n, staffId] of [[1, ids.nia], [2, ids.akosua]] as const) {
    await db().query(
      `INSERT IGNORE INTO event_staff (id, event_id, staff_id, created_at, updated_at, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [`65000000-0000-4000-8000-00000000000${n}`, events[3][0], staffId, ...by],
    );
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  seed()
    .then(() => console.log('Seeded demo data. Log in as nia@hopeplace.test / demo1234 (caseworker) or mary@hopeplace.test / demo1234 (admin).'))
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(closeDb);
}
