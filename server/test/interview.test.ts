import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { RowDataPacket } from 'mysql2/promise';
import request from 'supertest';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseModelJson, redact } from '../src/ai/decode.js';
import { createApp } from '../src/app.js';
import { closeDb, db } from '../src/lib/db.js';
import { seed } from '../src/seed.js';

/** Features from the Hope Place interview requirements check. */
const app = createApp();
let token = '';
const auth = () => ({ Authorization: `Bearer ${token}` });
const AMARA = '10000000-0000-4000-8000-000000000014';
const VISIT = '30000000-0000-4000-8000-000000000001';

beforeAll(async () => {
  for (const t of ['event_volunteers', 'event_staff', 'events', 'volunteers', 'donations', 'donors', 'report_reviews', 'reports', 'audit_log', 'media', 'recordings', 'consents', 'visit_notes', 'visits', 'family_members', 'clients', 'sequences', 'staff', 'schema_migrations']) {
    await db().query(`DROP TABLE IF EXISTS \`${t}\``);
  }
  await seed();
  const res = await request(app).post('/auth/login').send({ email: 'nia@hopeplace.test', password: 'demo1234' });
  token = res.body.token;
});

afterAll(closeDb);

/** A small real JPEG (a grey gradient, no faces). */
const photo = () =>
  sharp({ create: { width: 120, height: 80, channels: 3, background: { r: 120, g: 140, b: 160 } } }).jpeg().toBuffer();

const push = (changes: unknown[]) => request(app).post('/sync/push').set(auth()).send({ changes });

describe('case status, archive, community project, family link, map pin', () => {
  it('syncs the new client fields both ways', async () => {
    const id = randomUUID();
    const now = new Date().toISOString();
    const res = await push([
      {
        table: 'clients',
        op: 'upsert',
        row: {
          id, full_name: 'Siti Mensah', area: 'Riverside', case_status: 'ONE_OFF', community_project: 'Kampung Food Bank',
          linked_client_id: AMARA, linked_relationship: 'Daughter', latitude: 1.553512, longitude: 110.359321,
          created_at: now, updated_at: now,
        },
      },
    ]);
    expect(res.body.applied).toContain(id);
    const pull = await request(app).get('/sync/pull').set(auth());
    const row = pull.body.changes.clients.find((c: { id: string }) => c.id === id);
    expect(row).toMatchObject({ case_status: 'ONE_OFF', community_project: 'Kampung Food Bank', linked_client_id: AMARA, latitude: 1.553512, longitude: 110.359321 });
  });

  it('archives instead of deleting, and hides archived clients from the list by default', async () => {
    const later = new Date(Date.now() + 1000).toISOString();
    await push([{ table: 'clients', op: 'upsert', row: { id: AMARA, full_name: 'Amara Mensah', case_status: 'CLOSED', archived_at: later, updated_at: later } }]);
    const [rows] = await db().query<RowDataPacket[]>(`SELECT case_status, archived_at, deleted_at FROM clients WHERE id = ?`, [AMARA]);
    expect(rows[0].case_status).toBe('CLOSED');
    expect(rows[0].archived_at).not.toBeNull();
    expect(rows[0].deleted_at).toBeNull();
    const list = await request(app).get('/clients?limit=50').set(auth());
    expect(list.body.items.some((c: { id: string }) => c.id === AMARA)).toBe(false);
    const archived = await request(app).get('/clients?archived=only').set(auth());
    expect(archived.body.items.map((c: { id: string }) => c.id)).toEqual([AMARA]);
  });

  it('rejects a status the server does not know', async () => {
    const id = randomUUID();
    const now = new Date().toISOString();
    const res = await push([{ table: 'clients', op: 'upsert', row: { id, full_name: 'Bad Status', case_status: 'MAYBE', created_at: now, updated_at: now } }]);
    expect(res.body.rejected.map((r: { id: string }) => r.id)).toContain(id);
  });
});

describe('visit form sections and consent', () => {
  it('stores income, observations, SOP criteria, mood check and face-blur consent', async () => {
    const noteId = randomUUID();
    const consentId = randomUUID();
    const now = new Date().toISOString();
    const res = await push([
      {
        table: 'visit_notes', op: 'upsert',
        row: {
          id: noteId, visit_id: VISIT, household_income: 1450.5, income_sources: ['Odd jobs', 'JKM aid'], monthly_expenses: 1200,
          family_background: 'Husband passed away 2024', observations: 'Roof leaks in kitchen', sop_criteria: { income_below_threshold: true },
          mood_check: 'NEUTRAL', created_at: now, updated_at: now,
        },
      },
      { table: 'consents', op: 'upsert', row: { id: consentId, visit_id: VISIT, type: 'PHOTO', agreed: true, agreed_at: now, blur_faces: true, created_at: now, updated_at: now } },
    ]);
    expect(res.body.applied).toEqual([noteId, consentId]);
    const [notes] = await db().query<RowDataPacket[]>(`SELECT * FROM visit_notes WHERE id = ?`, [noteId]);
    expect(notes[0]).toMatchObject({ household_income: 1450.5, mood_check: 'NEUTRAL', income_sources: '["Odd jobs","JKM aid"]' });
    const [consents] = await db().query<RowDataPacket[]>(`SELECT blur_faces FROM consents WHERE id = ?`, [consentId]);
    expect(consents[0].blur_faces).toBe(1);
  });
});

describe('media capture', () => {
  it('pushes a photo row, uploads the file, and pulls it back with its path', async () => {
    const id = randomUUID();
    const now = new Date().toISOString();
    const res = await push([
      { table: 'media', op: 'upsert', row: { id, client_id: AMARA, visit_id: VISIT, kind: 'PHOTO', caption: 'Kitchen roof', blur_faces: true, created_at: now, updated_at: now } },
    ]);
    expect(res.body.applied).toContain(id);
    const up = await request(app).post(`/uploads/media/${id}`).set(auth()).attach('file', await photo(), 'roof.jpg');
    expect(up.status).toBe(200);
    expect(up.body.file_path).toBe(`media/${AMARA}/${id}.jpg`);
    // No faces marked and none found in a plain picture: the whole photo is blurred.
    expect(up.body.blurred).toBe('whole_photo');
    const get = await request(app).get(`/uploads/media/${id}`).set(auth());
    expect(get.status).toBe(200);
    expect(get.headers['x-blur-faces']).toBe('1');
    expect(get.headers['x-blurred']).toBe('1');
    const pull = await request(app).get('/sync/pull').set(auth());
    expect(pull.body.changes.media.find((m: { id: string }) => m.id === id)).toMatchObject({ kind: 'PHOTO', blur_faces: 1, file_path: `media/${AMARA}/${id}.jpg` });
  });

  it('blurs boxes marked by hand, and boxes marked after upload when the row syncs', async () => {
    const id = randomUUID();
    const t1 = new Date(Date.now() - 1000).toISOString();
    const box = '[{"x":0.1,"y":0.1,"w":0.3,"h":0.4}]';
    await push([{ table: 'media', op: 'upsert', row: { id, client_id: AMARA, visit_id: VISIT, kind: 'PHOTO', blur_faces: true, blur_regions: box, created_at: t1, updated_at: t1 } }]);
    const up = await request(app).post(`/uploads/media/${id}`).set(auth()).attach('file', await photo(), 'face.jpg');
    expect(up.body.blurred).toBe('hand');
    const [before] = await db().query<RowDataPacket[]>(`SELECT blurred_at FROM media WHERE id = ?`, [id]);
    await new Promise((r) => setTimeout(r, 20));
    const t2 = new Date().toISOString();
    await push([{ table: 'media', op: 'upsert', row: { id, client_id: AMARA, visit_id: VISIT, kind: 'PHOTO', blur_faces: true, blur_regions: '[{"x":0.6,"y":0.1,"w":0.3,"h":0.4}]', created_at: t1, updated_at: t2 } }]);
    const [after] = await db().query<RowDataPacket[]>(`SELECT blurred_at FROM media WHERE id = ?`, [id]);
    expect(new Date(after[0].blurred_at).getTime()).toBeGreaterThan(new Date(before[0].blurred_at).getTime());
  });

  it('does not keep a photo it cannot read to blur', async () => {
    const id = randomUUID();
    const now = new Date().toISOString();
    await push([{ table: 'media', op: 'upsert', row: { id, client_id: AMARA, kind: 'PHOTO', blur_faces: true, created_at: now, updated_at: now } }]);
    const up = await request(app).post(`/uploads/media/${id}`).set(auth()).attach('file', Buffer.from('not-a-picture'), 'x.jpg');
    expect(up.status).toBe(422);
    expect((await request(app).get(`/uploads/media/${id}`).set(auth())).status).toBe(404);
  });

  it('refuses a file type that does not match the media kind', async () => {
    const id = randomUUID();
    const now = new Date().toISOString();
    await push([{ table: 'media', op: 'upsert', row: { id, client_id: AMARA, kind: 'VIDEO', created_at: now, updated_at: now } }]);
    const up = await request(app).post(`/uploads/media/${id}`).set(auth()).attach('file', Buffer.from('x'), 'note.pdf');
    expect(up.status).toBe(400);
  });
});

describe('AI decode fallback', () => {
  let fake: Server;
  let lastBody: { model?: string; messages?: { content: string }[] } = {};
  let lastAuth = '';

  beforeAll(async () => {
    fake = createServer((req, res) => {
      let data = '';
      req.on('data', (c) => (data += c));
      req.on('end', () => {
        lastBody = JSON.parse(data);
        lastAuth = req.headers.authorization ?? '';
        res.setHeader('Content-Type', 'application/json');
        const content = '```json\n{"english":"My child is sick, no money for the clinic.","languages":["Malay","Iban"],"unclear":[]}\n```';
        res.end(JSON.stringify({ choices: [{ message: { content } }] }));
      });
    });
    await new Promise<void>((r) => fake.listen(0, '127.0.0.1', r));
  });
  afterAll(async () => {
    await new Promise((r) => fake.close(r));
    delete process.env.LLM_BASE_URL;
    delete process.env.LLM_MODEL;
    delete process.env.LLM_API_KEY;
  });

  it('says 503 when no model is configured', async () => {
    const status = await request(app).get('/ai/status').set(auth());
    expect(status.body.configured).toBe(false);
    const res = await request(app).post('/ai/decode').set(auth()).send({ text: 'anak sakit' });
    expect(res.status).toBe(503);
  });

  it('needs a signed-in user', async () => {
    const res = await request(app).post('/ai/decode').send({ text: 'anak sakit' });
    expect(res.status).toBe(401);
  });

  it('calls an OpenAI-compatible API with IC numbers masked', async () => {
    process.env.LLM_BASE_URL = `http://127.0.0.1:${(fake.address() as AddressInfo).port}/v1`;
    process.env.LLM_MODEL = 'qwen2.5:1.5b';
    process.env.LLM_API_KEY = 'test-key';
    const res = await request(app).post('/ai/decode').set(auth()).send({ text: 'Anak aku sakit, IC 850101-13-5012, nadai duit ke klinik' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ english: 'My child is sick, no money for the clinic.', languages: ['Malay', 'Iban'], model: 'qwen2.5:1.5b', redacted: true });
    expect(lastBody.model).toBe('qwen2.5:1.5b');
    expect(lastBody.messages?.[1].content).toContain('[IC]');
    expect(lastBody.messages?.[1].content).not.toContain('850101');
    expect(lastAuth).toBe('Bearer test-key');
  });
});

describe('decode helpers', () => {
  it('masks IC and phone numbers', () => {
    expect(redact('IC 850101135012, call 012-345 6789 or +60 11-2000 0014')).toBe('IC [IC], call [PHONE] or [PHONE]');
  });
  it('falls back to plain text when the model ignores the JSON format', () => {
    expect(parseModelJson('The child is sick.')).toEqual({
      english: 'The child is sick.',
      statements: [{ text: 'The child is sick.', block: 0 }],
      languages: [],
      unclear: [],
    });
  });
  it('keeps overview statements with the minute block they came from', () => {
    const r = parseModelJson(
      '{"english":"x","statements":[{"text":"Client name is Siti.","block":1},{"text":"Rent is RM 1.50 late.","block":"2"},{"text":"","block":3},"Two children."]}',
    );
    expect(r.statements).toEqual([
      { text: 'Client name is Siti.', block: 1 },
      { text: 'Rent is RM 1.50 late.', block: 2 },
      { text: 'Two children.', block: 0 },
    ]);
  });
});
