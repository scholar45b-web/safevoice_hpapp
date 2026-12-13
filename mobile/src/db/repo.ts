import { getDb } from './database';
import { emitLocalWrite } from './events';
import type { SyncTable } from './schema';
import type {
  Client,
  Consent,
  FamilyMember,
  Recording,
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
export async function listClients(search = ''): Promise<Client[]> {
  const db = await getDb();
  const q = `%${search.trim()}%`;
  return db.getAllAsync<Client>(
    `SELECT * FROM clients WHERE deleted_at IS NULL
       AND (? = '%%' OR full_name LIKE ? OR client_no LIKE ? OR ic_no LIKE ? OR area LIKE ?)
     ORDER BY full_name COLLATE NOCASE LIMIT 200`,
    q,
    q,
    q,
    q,
    q,
  );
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

export async function listFamily(clientId: string): Promise<FamilyMember[]> {
  return (await getDb()).getAllAsync<FamilyMember>(
    `SELECT * FROM family_members WHERE client_id = ? AND deleted_at IS NULL ORDER BY created_at`,
    clientId,
  );
}

// ---------- Visits ----------
const visitSelect = `SELECT v.*, c.full_name AS client_name, c.client_no AS client_no, c.area AS client_area
  FROM visits v JOIN clients c ON c.id = v.client_id`;

export async function listVisitsByDate(dateKey: string, staffId?: string | null): Promise<VisitWithClient[]> {
  return (await getDb()).getAllAsync<VisitWithClient>(
    `${visitSelect} WHERE v.visit_date = ? AND v.deleted_at IS NULL AND v.status <> 'CANCELLED'
       AND (? IS NULL OR v.staff_id = ?)
     ORDER BY v.time_slot`,
    dateKey,
    staffId ?? null,
    staffId ?? null,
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
export async function setRecordingLocal(id: string, localUri: string): Promise<void> {
  // Local-only columns: no outbox entry needed.
  await (await getDb()).runAsync(`UPDATE recordings SET local_uri = ?, uploaded = 0 WHERE id = ?`, localUri, id);
  emitLocalWrite();
}

// ---------- Sync status ----------
export async function pendingCount(): Promise<number> {
  const row = await (await getDb()).getFirstAsync<{ n: number }>(
    `SELECT COUNT(DISTINCT table_name || ':' || record_id) AS n FROM outbox`,
  );
  const files = await (await getDb()).getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM recordings WHERE local_uri IS NOT NULL AND uploaded = 0 AND deleted_at IS NULL`,
  );
  return (row?.n ?? 0) + (files?.n ?? 0);
}
export async function failedCount(): Promise<number> {
  const row = await (await getDb()).getFirstAsync<{ n: number }>(
    `SELECT COUNT(DISTINCT record_id) AS n FROM outbox WHERE last_error IS NOT NULL`,
  );
  return row?.n ?? 0;
}

export type { Visit };
