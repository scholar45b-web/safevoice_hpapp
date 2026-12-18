import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { closeDb, db } from '../src/lib/db.js';
import { seed } from '../src/seed.js';

const app = createApp();
let nia = '';
let mary = '';
let akosua = '';
const NIA_ID = '00000000-0000-4000-8000-000000000001';
const REPORT = '50000000-0000-4000-8000-000000000001';

async function login(email: string, password = 'demo1234') {
  return request(app).post('/auth/login').send({ email, password });
}
const push = (token: string, changes: unknown[]) => request(app).post('/sync/push').set('Authorization', `Bearer ${token}`).send({ changes });

beforeAll(async () => {
  for (const t of ['event_volunteers', 'event_staff', 'events', 'volunteers', 'donations', 'donors', 'report_reviews', 'reports', 'audit_log', 'media', 'recordings', 'consents', 'visit_notes', 'visits', 'family_members', 'clients', 'sequences', 'staff', 'schema_migrations']) {
    await db().query(`DROP TABLE IF EXISTS \`${t}\``);
  }
  await seed();
  nia = (await login('nia@hopeplace.test')).body.token;
  mary = (await login('mary@hopeplace.test')).body.token;
  akosua = (await login('akosua@hopeplace.test')).body.token;
});
afterAll(closeDb);

describe('admin pull', () => {
  it('gives the admin donations, volunteers and the calendar, and staff emails', async () => {
    const res = await request(app).get('/sync/pull').set('Authorization', `Bearer ${mary}`);
    expect(res.body.changes.donations.length).toBe(6);
    expect(res.body.changes.volunteers.length).toBe(4);
    expect(res.body.changes.events.length).toBe(5);
    expect(res.body.staff.find((s: { id: string }) => s.id === NIA_ID).email).toBe('nia@hopeplace.test');
  });
  it('gives a caseworker only the meeting they are invited to, and no donations', async () => {
    const res = await request(app).get('/sync/pull').set('Authorization', `Bearer ${nia}`);
    expect(res.body.changes.donations).toEqual([]);
    expect(res.body.changes.events.map((e: { type: string }) => e.type)).toEqual(['MEETING']);
    expect(res.body.staff[0].email).toBeUndefined();
  });
});

describe('report review', () => {
  const now = () => new Date().toISOString();
  it('refuses a reject with no reason', async () => {
    const res = await push(mary, [{ table: 'reports', op: 'upsert', row: { id: REPORT, status: 'REJECTED', updated_at: now() } }]);
    expect(res.body.rejected[0].reason).toBe('reject_needs_reason');
  });
  it('keeps the reason and lets the caseworker send it again', async () => {
    const reject = await push(mary, [
      { table: 'reports', op: 'upsert', row: { id: REPORT, status: 'REJECTED', review_note: 'Add who calls the school.', updated_at: now() } },
      { table: 'report_reviews', op: 'upsert', row: { id: randomUUID(), report_id: REPORT, admin_id: 'x', action: 'REJECT', reason: 'Add who calls the school.', created_at: now(), updated_at: now() } },
    ]);
    expect(reject.body.applied.length).toBe(2);
    // The caseworker can't approve it, but can send it again.
    const approve = await push(nia, [{ table: 'reports', op: 'upsert', row: { id: REPORT, status: 'APPROVED', updated_at: now() } }]);
    const [[after]] = (await db().query(`SELECT status FROM reports WHERE id = ?`, [REPORT])) as unknown as [{ status: string }[]];
    expect(approve.body.applied).toContain(REPORT);
    expect(after.status).toBe('REJECTED');
    await push(nia, [{ table: 'reports', op: 'upsert', row: { id: REPORT, status: 'SENT', updated_at: now() } }]);
    const [[resent]] = (await db().query(`SELECT status FROM reports WHERE id = ?`, [REPORT])) as unknown as [{ status: string }[]];
    expect(resent.status).toBe('SENT');
  });
  it('refuses admin-only tables from a caseworker', async () => {
    const res = await push(nia, [{ table: 'donations', op: 'upsert', row: { id: randomUUID(), received_on: '2026-12-18', amount: 1, updated_at: now() } }]);
    expect(res.body.rejected[0].reason).toBe('admin_only');
  });
});

describe('who may open a file', () => {
  const AMARA = '10000000-0000-4000-8000-000000000014';
  const at = (t: string) => ({ Authorization: `Bearer ${t}` });
  it("gives a client's document to their caseworker and the admin, not to another area's caseworker", async () => {
    const id = randomUUID();
    const now = new Date().toISOString();
    await push(nia, [{ table: 'media', op: 'upsert', row: { id, client_id: AMARA, kind: 'DOCUMENT', created_at: now, updated_at: now } }]);
    expect((await request(app).post(`/uploads/media/${id}`).set(at(nia)).attach('file', Buffer.from('%PDF-1.4'), 'note.pdf')).status).toBe(200);
    expect((await request(app).get(`/uploads/media/${id}`).set(at(nia))).status).toBe(200);
    expect((await request(app).get(`/uploads/media/${id}`).set(at(mary))).status).toBe(200);
    expect((await request(app).get(`/uploads/media/${id}`).set(at(akosua))).status).toBe(404);
  });
  it('keeps admin photos of donations away from caseworkers', async () => {
    const id = randomUUID();
    const now = new Date().toISOString();
    const res = await push(mary, [{ table: 'media', op: 'upsert', row: { id, client_id: null, donation_id: '61000000-0000-4000-8000-000000000001', kind: 'DOCUMENT', created_at: now, updated_at: now } }]);
    expect(res.body.applied).toContain(id);
    await request(app).post(`/uploads/media/${id}`).set(at(mary)).attach('file', Buffer.from('%PDF-1.4'), 'gift.pdf');
    expect((await request(app).get(`/uploads/media/${id}`).set(at(nia))).status).toBe(404);
    expect((await request(app).get(`/uploads/media/${id}`).set(at(mary))).status).toBe(200);
    const blocked = await push(nia, [{ table: 'media', op: 'upsert', row: { id: randomUUID(), client_id: null, kind: 'DOCUMENT', created_at: now, updated_at: now } }]);
    expect(blocked.body.rejected[0].reason).toBe('admin_only');
  });
});

describe('who may send changes', () => {
  const AMARA = '10000000-0000-4000-8000-000000000014';
  const NIA_VISIT = '30000000-0000-4000-8000-000000000001';
  const now = () => new Date().toISOString();
  it("refuses another area's caseworker editing a client or adding to its visit", async () => {
    const edit = await push(akosua, [{ table: 'clients', op: 'upsert', row: { id: AMARA, full_name: 'Changed', updated_at: now() } }]);
    expect(edit.body.rejected[0]).toEqual({ id: AMARA, reason: 'not_yours' });
    const note = randomUUID();
    const add = await push(akosua, [{ table: 'visit_notes', op: 'upsert', row: { id: note, visit_id: NIA_VISIT, created_at: now(), updated_at: now() } }]);
    expect(add.body.rejected[0]).toEqual({ id: note, reason: 'not_yours' });
  });
  it('still lets the client’s own caseworker, and any caseworker adding a new client', async () => {
    const note = randomUUID();
    expect((await push(nia, [{ table: 'visit_notes', op: 'upsert', row: { id: note, visit_id: NIA_VISIT, created_at: now(), updated_at: now() } }])).body.applied).toContain(note);
    const fresh = randomUUID();
    expect((await push(akosua, [{ table: 'clients', op: 'upsert', row: { id: fresh, full_name: 'New Person', area: 'Riverside', created_at: now(), updated_at: now() } }])).body.applied).toContain(fresh);
  });
});

describe('own password', () => {
  it('needs the current password, then works', async () => {
    const auth = { Authorization: `Bearer ${mary}` };
    expect((await request(app).post('/auth/password').set(auth).send({ current_password: 'wrong', new_password: 'mary-new-1' })).status).toBe(400);
    expect((await request(app).post('/auth/password').set(auth).send({ current_password: 'demo1234', new_password: 'mary-new-1' })).status).toBe(200);
    expect((await login('mary@hopeplace.test', 'mary-new-1')).status).toBe(200);
  });
});

describe('staff accounts', () => {
  it('only an admin may change them', async () => {
    const res = await request(app).post(`/staff/${NIA_ID}/password`).set('Authorization', `Bearer ${nia}`).send({ password: 'new-pass-1' });
    expect(res.status).toBe(403);
  });
  it('changes email and password, and a switched-off account cannot sign in', async () => {
    const auth = { Authorization: `Bearer ${mary}` };
    expect((await request(app).patch(`/staff/${NIA_ID}`).set(auth).send({ email: 'nia.adu@hopeplace.test' })).status).toBe(200);
    expect((await request(app).post(`/staff/${NIA_ID}/password`).set(auth).send({ password: 'new-pass-1' })).status).toBe(200);
    expect((await login('nia.adu@hopeplace.test', 'new-pass-1')).status).toBe(200);
    await request(app).patch(`/staff/${NIA_ID}`).set(auth).send({ active: false });
    expect((await login('nia.adu@hopeplace.test', 'new-pass-1')).status).toBe(403);
  });
});
