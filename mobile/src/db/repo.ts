import { getDb } from './database';
import { emitDataChanged, emitLocalWrite } from './events';
import type { SyncTable } from './schema';
import type {
  Client,
  Consent,
  FamilyMember,
  Media,
  Recording,
  ReportWithClient,
  RecordingWithVisit,
  Staff,
  Visit,
  VisitNote,
  VisitWithClient,
} from './types';
import { newId, nowIso } from '@/lib/ids';

let currentStaffId: string | null = null;
export function setCurrentStaffId(id: string | null): void {
  currentStaffId = id;
}
export function getCurrentStaffId(): string | null {
  return currentStaffId;
}

type Row = Record<string, string | number | null>;

/**
 * The only way screens write data. In one transaction: upsert the row (stamped with updated_at/updated_by,
 * synced = 0) and add an outbox entry so the sync engine pushes it later.
 */
export async function saveRow<T extends Row>(table: SyncTable, values: T & { id?: string }): Promise<string> {
  const db = await getDb();
  const id = values.id ?? newId();
  const now = nowIso();
  const existing = await db.getFirstAsync<{ id: string }>(`SELECT id FROM ${table} WHERE id = ?`, id);
  const row: Row = {
    ...values,
    id,
    updated_at: now,
    updated_by: currentStaffId,
    synced: 0,
  };
  if (!existing) {
    row.created_at = now;
    row.created_by = currentStaffId;
  }
  const cols = Object.keys(row);
  await db.withTransactionAsync(async () => {
    if (existing) {
      // Partial update: only the columns the screen passed (an INSERT .. ON CONFLICT would trip NOT NULL checks first).
      const sets = cols.filter((c) => c !== 'id').map((c) => `${c} = ?`).join(', ');
      await db.runAsync(`UPDATE ${table} SET ${sets} WHERE id = ?`, [...cols.filter((c) => c !== 'id').map((c) => row[c] ?? null), id]);
    } else {
      await db.runAsync(
        `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
        cols.map((c) => row[c] ?? null),
      );
    }
    await db.runAsync(`INSERT INTO outbox (table_name, record_id, op, created_at) VALUES (?, ?, 'upsert', ?)`, table, id, now);
  });
  emitLocalWrite();
  return id;
}

/** Soft delete: keeps the row so the deletion syncs to the server. */
export async function softDelete(table: SyncTable, id: string): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE ${table} SET deleted_at = ?, updated_at = ?, updated_by = ?, synced = 0 WHERE id = ?`,
      now,
      now,
      currentStaffId,
      id,
    );
    await db.runAsync(`INSERT INTO outbox (table_name, record_id, op, created_at) VALUES (?, ?, 'delete', ?)`, table, id, now);
  });
  emitLocalWrite();
}

// ---------- Staff ----------
export async function listStaff(): Promise<Staff[]> {
  return (await getDb()).getAllAsync<Staff>(`SELECT * FROM staff ORDER BY name`);
}
export async function getStaff(id: string): Promise<Staff | null> {
  return (await getDb()).getFirstAsync<Staff>(`SELECT * FROM staff WHERE id = ?`, id);
}

// ---------- Clients ----------
export const CLIENT_PAGE = 100;
export interface ClientFilter {
  search?: string;
  /** 'active' hides archived clients (default), 'archived' shows only them. */
  archive?: 'active' | 'archived' | 'all';
  tag?: string | null;
  communityOnly?: boolean;
  area?: string | null;
}

function clientWhere(f: ClientFilter): { sql: string; params: (string | number)[] } {
  const where = ['deleted_at IS NULL'];
  const params: (string | number)[] = [];
  const search = f.search?.trim();
  if (search) {
    const q = `%${search}%`;
    where.push('(full_name LIKE ? OR client_no LIKE ? OR ic_no LIKE ? OR area LIKE ? OR community_project LIKE ?)');
    params.push(q, q, q, q, q);
  }
  if ((f.archive ?? 'active') === 'active') where.push('archived_at IS NULL');
  if (f.archive === 'archived') where.push('archived_at IS NOT NULL');
  if (f.tag) {
    // tags is a JSON array of strings, e.g. ["Elderly","Single Parent"].
    where.push('tags LIKE ?');
    params.push(`%${JSON.stringify(f.tag)}%`);
  }
  if (f.communityOnly) where.push("community_project IS NOT NULL AND community_project <> ''");
  if (f.area) {
    where.push('area = ?');
    params.push(f.area);
  }
  return { sql: where.join(' AND '), params };
}

/** One page of clients. No fixed cap: screens ask for more pages as the user scrolls. */
export async function listClients(filter: ClientFilter | string = {}, limit = CLIENT_PAGE, offset = 0): Promise<Client[]> {
  const f = typeof filter === 'string' ? { search: filter } : filter;
  const { sql, params } = clientWhere(f);
  return (await getDb()).getAllAsync<Client>(
    `SELECT * FROM clients WHERE ${sql} ORDER BY full_name COLLATE NOCASE LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
}
export async function countClients(filter: ClientFilter = {}): Promise<number> {
  const { sql, params } = clientWhere(filter);
  const row = await (await getDb()).getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM clients WHERE ${sql}`, params);
  return row?.n ?? 0;
}
export async function listLinkedClients(clientId: string): Promise<Client[]> {
  return (await getDb()).getAllAsync<Client>(
    `SELECT * FROM clients WHERE linked_client_id = ? AND deleted_at IS NULL ORDER BY full_name COLLATE NOCASE`,
    clientId,
  );
}
/** Areas seen on this phone, for filter chips. */
export async function listAreas(): Promise<string[]> {
  const rows = await (await getDb()).getAllAsync<{ area: string }>(
    `SELECT DISTINCT area FROM clients WHERE area IS NOT NULL AND area <> '' AND deleted_at IS NULL ORDER BY area`,
  );
  return rows.map((r) => r.area);
}
export async function getClient(id: string): Promise<Client | null> {
  return (await getDb()).getFirstAsync<Client>(`SELECT * FROM clients WHERE id = ?`, id);
}
export async function findClientByIc(icNo: string, excludeId?: string): Promise<Client | null> {
  return (await getDb()).getFirstAsync<Client>(
    `SELECT * FROM clients WHERE ic_no = ? AND deleted_at IS NULL AND id <> ?`,
    icNo,
    excludeId ?? '',
  );
}

/** Any family member (of any client) already registered with this IC number. */
export async function findFamilyByIc(icNo: string, excludeId?: string): Promise<(FamilyMember & { client_name: string }) | null> {
  return (await getDb()).getFirstAsync<FamilyMember & { client_name: string }>(
    `SELECT f.*, c.full_name AS client_name FROM family_members f JOIN clients c ON c.id = f.client_id
     WHERE f.ic_no = ? AND f.deleted_at IS NULL AND f.id <> ?`,
    icNo,
    excludeId ?? '',
  );
}

export async function listFamily(clientId: string): Promise<FamilyMember[]> {
  return (await getDb()).getAllAsync<FamilyMember>(
    `SELECT * FROM family_members WHERE client_id = ? AND deleted_at IS NULL ORDER BY created_at`,
    clientId,
  );
}

// ---------- Visits ----------
const visitSelect = `SELECT v.*, c.full_name AS client_name, c.client_no AS client_no, c.area AS client_area
  FROM visits v JOIN clients c ON c.id = v.client_id`;

export async function listVisitsByDate(dateKey: string, staffId?: string | null, area?: string | null): Promise<VisitWithClient[]> {
  return (await getDb()).getAllAsync<VisitWithClient>(
    `${visitSelect} WHERE v.visit_date = ? AND v.deleted_at IS NULL AND v.status <> 'CANCELLED'
       AND (? IS NULL OR v.staff_id = ?)
       AND (? IS NULL OR c.area = ?)
     ORDER BY v.time_slot`,
    dateKey,
    staffId ?? null,
    staffId ?? null,
    area ?? null,
    area ?? null,
  );
}
/** The client's visit today, if any: photos and videos attach to it so consent is recorded per visit. */
export async function todaysVisitForClient(clientId: string, dateKey: string): Promise<VisitWithClient | null> {
  return (await getDb()).getFirstAsync<VisitWithClient>(
    `${visitSelect} WHERE v.client_id = ? AND v.visit_date = ? AND v.deleted_at IS NULL AND v.status <> 'CANCELLED'`,
    clientId,
    dateKey,
  );
}
export async function listVisitsForClient(clientId: string): Promise<VisitWithClient[]> {
  return (await getDb()).getAllAsync<VisitWithClient>(
    `${visitSelect} WHERE v.client_id = ? AND v.deleted_at IS NULL ORDER BY v.visit_date, v.time_slot`,
    clientId,
  );
}
export async function getVisit(id: string): Promise<VisitWithClient | null> {
  return (await getDb()).getFirstAsync<VisitWithClient>(`${visitSelect} WHERE v.id = ?`, id);
}
export async function visitDatesInMonth(year: number, month: number): Promise<string[]> {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-%`;
  const rows = await (await getDb()).getAllAsync<{ visit_date: string }>(
    `SELECT DISTINCT visit_date FROM visits WHERE visit_date LIKE ? AND deleted_at IS NULL AND status <> 'CANCELLED'`,
    prefix,
  );
  return rows.map((r) => r.visit_date);
}

/** Visits per day in a month, for colouring the schedule calendar. */
export async function visitCountsInMonth(year: number, month: number, staffId?: string | null): Promise<Record<string, number>> {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-%`;
  const rows = await (await getDb()).getAllAsync<{ visit_date: string; n: number }>(
    `SELECT visit_date, COUNT(*) AS n FROM visits
     WHERE visit_date LIKE ? AND deleted_at IS NULL AND status <> 'CANCELLED' AND (? IS NULL OR staff_id = ?)
     GROUP BY visit_date`,
    prefix,
    staffId ?? null,
    staffId ?? null,
  );
  return Object.fromEntries(rows.map((r) => [r.visit_date, r.n]));
}

export interface DayCounts {
  visits: number;
  pendingSync: number;
  followUps: number;
}
export async function dayCounts(dateKey: string, staffId?: string | null): Promise<DayCounts> {
  const db = await getDb();
  const v = await db.getFirstAsync<{ n: number; f: number }>(
    `SELECT COUNT(*) AS n, SUM(CASE WHEN type = 'FOLLOW_UP' THEN 1 ELSE 0 END) AS f FROM visits
     WHERE visit_date = ? AND deleted_at IS NULL AND status <> 'CANCELLED' AND (? IS NULL OR staff_id = ?)`,
    dateKey,
    staffId ?? null,
    staffId ?? null,
  );
  return { visits: v?.n ?? 0, followUps: v?.f ?? 0, pendingSync: await pendingCount() };
}

// ---------- Notes, consent, recordings ----------
export async function getVisitNote(visitId: string): Promise<VisitNote | null> {
  return (await getDb()).getFirstAsync<VisitNote>(
    `SELECT * FROM visit_notes WHERE visit_id = ? AND deleted_at IS NULL`,
    visitId,
  );
}
export async function getConsent(visitId: string, type: Consent['type'] = 'RECORDING'): Promise<Consent | null> {
  return (await getDb()).getFirstAsync<Consent>(
    `SELECT * FROM consents WHERE visit_id = ? AND type = ? AND deleted_at IS NULL ORDER BY updated_at DESC`,
    visitId,
    type,
  );
}
const recordingSelect = `SELECT r.*, v.visit_date, v.type AS visit_type, v.client_id, c.full_name AS client_name
  FROM recordings r JOIN visits v ON v.id = r.visit_id JOIN clients c ON c.id = v.client_id`;
export async function listRecordingsForClient(clientId: string): Promise<RecordingWithVisit[]> {
  return (await getDb()).getAllAsync<RecordingWithVisit>(
    `${recordingSelect} WHERE v.client_id = ? AND r.deleted_at IS NULL ORDER BY r.created_at`,
    clientId,
  );
}
export async function listAllRecordings(): Promise<RecordingWithVisit[]> {
  return (await getDb()).getAllAsync<RecordingWithVisit>(
    `${recordingSelect} WHERE r.deleted_at IS NULL ORDER BY r.created_at DESC LIMIT 200`,
  );
}
export async function getRecording(id: string): Promise<Recording | null> {
  return (await getDb()).getFirstAsync<Recording>(`SELECT * FROM recordings WHERE id = ?`, id);
}
// ---------- Media (photos, videos, observation documents) ----------
export async function listMediaForClient(clientId: string): Promise<Media[]> {
  return (await getDb()).getAllAsync<Media>(
    `SELECT * FROM media WHERE client_id = ? AND deleted_at IS NULL ORDER BY created_at DESC`,
    clientId,
  );
}
export async function setMediaLocal(id: string, localUri: string): Promise<void> {
  // Local-only columns: no outbox entry needed.
  await (await getDb()).runAsync(`UPDATE media SET local_uri = ?, uploaded = 0 WHERE id = ?`, localUri, id);
  emitLocalWrite();
}

export async function setRecordingLocal(id: string, localUri: string): Promise<void> {
  // Local-only columns: no outbox entry needed.
  await (await getDb()).runAsync(`UPDATE recordings SET local_uri = ?, uploaded = 0 WHERE id = ?`, localUri, id);
  emitLocalWrite();
}

// ---------- Local settings (this phone only, never synced) ----------
export async function getSetting(key: string): Promise<string | null> {
  const row = await (await getDb()).getFirstAsync<{ value: string }>(`SELECT value FROM meta WHERE key = ?`, `setting:${key}`);
  return row?.value ?? null;
}
export async function setSetting(key: string, value: string): Promise<void> {
  await (await getDb()).runAsync(
    `INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    `setting:${key}`,
    value,
  );
  emitDataChanged();
}

// ---------- Sync status ----------
export async function pendingCount(): Promise<number> {
  const row = await (await getDb()).getFirstAsync<{ n: number }>(
    `SELECT COUNT(DISTINCT table_name || ':' || record_id) AS n FROM outbox`,
  );
  const files = await (await getDb()).getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM recordings WHERE local_uri IS NOT NULL AND uploaded = 0 AND deleted_at IS NULL`,
  );
  const media = await (await getDb()).getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM media WHERE local_uri IS NOT NULL AND uploaded = 0 AND deleted_at IS NULL`,
  );
  return (row?.n ?? 0) + (files?.n ?? 0) + (media?.n ?? 0);
}
export async function failedCount(): Promise<number> {
  const row = await (await getDb()).getFirstAsync<{ n: number }>(
    `SELECT COUNT(DISTINCT record_id) AS n FROM outbox WHERE last_error IS NOT NULL`,
  );
  return row?.n ?? 0;
}

export type { Visit };

// ---------- Visit reports ----------
const reportSelect = `SELECT r.*, c.full_name AS client_name, c.client_no, s.name AS staff_name
  FROM reports r JOIN clients c ON c.id = r.client_id LEFT JOIN staff s ON s.id = r.staff_id`;
export async function getReportForVisit(visitId: string): Promise<ReportWithClient | null> {
  return (await getDb()).getFirstAsync<ReportWithClient>(
    `${reportSelect} WHERE r.visit_id = ? AND r.deleted_at IS NULL ORDER BY r.updated_at DESC`,
    visitId,
  );
}
export async function getReport(id: string): Promise<ReportWithClient | null> {
  return (await getDb()).getFirstAsync<ReportWithClient>(`${reportSelect} WHERE r.id = ?`, id);
}
/** Reports caseworkers have sent, newest first: the admin's inbox. */
export async function listSentReports(): Promise<ReportWithClient[]> {
  return (await getDb()).getAllAsync<ReportWithClient>(
    `${reportSelect} WHERE r.status <> 'DRAFT' AND r.deleted_at IS NULL ORDER BY COALESCE(r.sent_at, r.updated_at) DESC LIMIT 200`,
  );
}
/** The newest recording for a visit, whose transcript the report is drafted from. */
export async function latestRecordingForVisit(visitId: string): Promise<Recording | null> {
  return (await getDb()).getFirstAsync<Recording>(
    `SELECT * FROM recordings WHERE visit_id = ? AND deleted_at IS NULL ORDER BY created_at DESC`,
    visitId,
  );
}

/** Recordings saved after `sinceIso`: the badge on the ear button and on Reports. */
export async function countRecordingsSince(sinceIso: string): Promise<number> {
  const row = await (await getDb()).getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM recordings WHERE created_at > ? AND deleted_at IS NULL`,
    sinceIso,
  );
  return row?.n ?? 0;
}
