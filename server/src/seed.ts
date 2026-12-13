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
