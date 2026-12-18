import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { closeDb, db } from '../src/lib/db.js';
import { seed } from '../src/seed.js';
import { importClients } from '../scripts/import-csv.js';

const app = createApp();
let niaToken = '';
let maryToken = '';

async function login(email: string): Promise<string> {
  const res = await request(app).post('/auth/login').send({ email, password: 'demo1234' });
  expect(res.status).toBe(200);
  return res.body.token as string;
}

beforeAll(async () => {
  for (const t of ['event_volunteers', 'event_staff', 'events', 'volunteers', 'donations', 'donors', 'report_reviews', 'reports', 'audit_log', 'media', 'recordings', 'consents', 'visit_notes', 'visits', 'family_members', 'clients', 'sequences', 'staff', 'schema_migrations']) {
    await db().query(`DROP TABLE IF EXISTS \`${t}\``);
  }
  await seed();
  niaToken = await login('nia@hopeplace.test');
  maryToken = await login('mary@hopeplace.test');
});

afterAll(closeDb);

describe('auth', () => {
  it('rejects a wrong password', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'nia@hopeplace.test', password: 'nope' });
    expect(res.status).toBe(401);
  });
  it('blocks sync without a token', async () => {
    const res = await request(app).get('/sync/pull');
    expect(res.status).toBe(401);
  });
});

describe('sync', () => {
  it('pulls only what a caseworker may see', async () => {
    const res = await request(app).get('/sync/pull').set('Authorization', `Bearer ${niaToken}`);
    expect(res.status).toBe(200);
    const names = res.body.changes.clients.map((c: { full_name: string }) => c.full_name).sort();
    expect(names).toEqual(['Amara Mensah', 'Eric Chua', 'Nur Mazlina']);
    expect(res.body.changes.visits.every((v: { visit_date: string }) => /^\d{4}-\d{2}-\d{2}$/.test(v.visit_date))).toBe(true);
    expect(res.body.staff.length).toBe(3);
  });

  it('admins see every client', async () => {
    const res = await request(app).get('/sync/pull').set('Authorization', `Bearer ${maryToken}`);
    expect(res.body.changes.clients.length).toBe(5);
  });

  it('creates a client offline and assigns the next client number', async () => {
    const id = randomUUID();
    const now = new Date().toISOString();
    const res = await request(app)
      .post('/sync/push')
      .set('Authorization', `Bearer ${niaToken}`)
      .send({
        changes: [
          {
            table: 'clients',
            op: 'upsert',
            row: { id, full_name: 'Test Client', ic_no: '111111135999', area: 'Matang', tags: ['Elderly'], created_at: now, updated_at: now },
          },
        ],
      });
    expect(res.status).toBe(200);
    expect(res.body.applied).toContain(id);
    expect(res.body.assigned[id]).toBe('SV-0044');

    // The creator can now pull it even though it is outside their area.
    const pull = await request(app).get('/sync/pull').set('Authorization', `Bearer ${niaToken}`);
    expect(pull.body.changes.clients.some((c: { id: string }) => c.id === id)).toBe(true);
  });

  it('keeps the newer edit (last write wins)', async () => {
    const id = randomUUID();
    const t1 = '2026-12-01T10:00:00.000Z';
    const t2 = '2026-12-01T11:00:00.000Z';
    const push = (name: string, at: string) =>
      request(app)
        .post('/sync/push')
        .set('Authorization', `Bearer ${niaToken}`)
        .send({ changes: [{ table: 'clients', op: 'upsert', row: { id, full_name: name, created_at: t1, updated_at: at } }] });
    await push('Newer name', t2);
    const stale = await push('Older name', t1);
    expect(stale.body.skipped).toContain(id);
    const [rows] = await db().query<import('mysql2/promise').RowDataPacket[]>(`SELECT full_name FROM clients WHERE id = ?`, [id]);
    expect(rows[0].full_name).toBe('Newer name');
  });

  it('rejects a duplicate IC number without blocking other changes', async () => {
    const dupe = randomUUID();
    const ok = randomUUID();
    const now = new Date().toISOString();
    const res = await request(app)
      .post('/sync/push')
      .set('Authorization', `Bearer ${niaToken}`)
      .send({
        changes: [
          { table: 'clients', op: 'upsert', row: { id: dupe, full_name: 'Copy of Amara', ic_no: '850101135012', created_at: now, updated_at: now } },
          { table: 'clients', op: 'upsert', row: { id: ok, full_name: 'Fine Client', created_at: now, updated_at: now } },
        ],
      });
    expect(res.body.rejected[0]).toEqual({ id: dupe, reason: 'duplicate_ic:SV-0014' });
    expect(res.body.applied).toContain(ok);
  });

  it('pull with since returns only newer rows', async () => {
    const first = await request(app).get('/sync/pull').set('Authorization', `Bearer ${niaToken}`);
    const since = first.body.serverTime;
    const again = await request(app).get(`/sync/pull?since=${encodeURIComponent(since)}`).set('Authorization', `Bearer ${niaToken}`);
    expect(again.body.changes.clients).toEqual([]);
  });
});

describe('csv import', () => {
  it('imports valid rows and skips bad and duplicate ones', async () => {
    const csv = await readFile(new URL('../scripts/sample-clients.csv', import.meta.url), 'utf8');
    const first = await importClients(csv);
    expect(first.inserted).toBe(4);
    expect(first.skipped.map((s) => s.reason)).toEqual(['name is missing']);
    const second = await importClients(csv);
    expect(second.inserted).toBe(1); // only the row without an IC can't be detected as a duplicate
    expect(second.skipped.filter((s) => s.reason === 'duplicate IC').length).toBe(3);
  });
});
