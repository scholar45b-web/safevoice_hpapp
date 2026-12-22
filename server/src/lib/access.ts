import type { RowDataPacket } from 'mysql2/promise';
import type { AuthUser } from './auth.js';
import { db } from './db.js';

/**
 * Who may see what. One place for the rule that sync pulls and file downloads both follow:
 * an admin sees everything; a caseworker sees clients in their area, clients they created, and clients with a
 * visit assigned to them, plus those clients' visits and everything hanging off them.
 */
export function myClientsSql(user: AuthUser): { sql: string; params: unknown[] } {
  return {
    sql: `(SELECT c.id FROM clients c WHERE c.area = ? OR c.created_by = ?
           UNION SELECT v.client_id FROM visits v WHERE v.staff_id = ?)`,
    params: [user.area, user.id, user.id],
  };
}

export function myVisitsSql(user: AuthUser): { sql: string; params: unknown[] } {
  const clients = myClientsSql(user);
  return {
    sql: `(SELECT v.id FROM visits v WHERE v.staff_id = ? OR v.created_by = ? OR v.client_id IN ${clients.sql})`,
    params: [user.id, user.id, ...clients.params],
  };
}

async function exists(sql: string, params: unknown[]): Promise<boolean> {
  const [rows] = await db().query<RowDataPacket[]>(sql, params);
  return rows.length > 0;
}

/**
 * May this person open the file of this photo, video or document? Client photos are private to the caseworker who
 * took them and the caseworker of that visit; admins see everything. A photo with no client belongs to a donation
 * or an event: admins only.
 */
export async function canSeeMedia(user: AuthUser, row: { client_id: string | null; visit_id?: string | null; created_by: string | null }): Promise<boolean> {
  if (user.role === 'ADMIN') return true;
  if (!row.client_id) return false;
  if (row.created_by === user.id) return true;
  if (!row.visit_id) return false;
  return exists(`SELECT 1 FROM visits WHERE id = ? AND staff_id = ? LIMIT 1`, [row.visit_id, user.id]);
}

/** Which media rows a caseworker's phone receives: the same rule as canSeeMedia. */
export function myMediaSql(user: AuthUser): { sql: string; params: unknown[] } {
  return { sql: `(t.created_by = ? OR t.visit_id IN (SELECT v.id FROM visits v WHERE v.staff_id = ?))`, params: [user.id, user.id] };
}

/** May this person open the sound file of this recording? Same rule, through the recording's visit. */
export async function canSeeRecording(user: AuthUser, row: { visit_id: string; created_by: string | null }): Promise<boolean> {
  if (user.role === 'ADMIN') return true;
  if (row.created_by === user.id) return true;
  const mine = myVisitsSql(user);
  return exists(`SELECT 1 FROM visits WHERE id = ? AND id IN ${mine.sql} LIMIT 1`, [row.visit_id, ...mine.params]);
}

/** Tables whose rows hang off a visit, and tables whose rows hang off a client. */
const BY_VISIT = new Set(['visit_notes', 'consents', 'recordings', 'reports']);
const BY_CLIENT = new Set(['family_members', 'media', 'visits']);

/**
 * May a caseworker write this row? Checked on every pushed change, against the same rule as pulls:
 * - an existing row must already be theirs to see (they can't edit someone else's client by guessing an id);
 * - a new or changed row may only point at a client or visit they can see.
 * A caseworker may always add a brand-new client. Admins may write anything.
 */
export async function mayWrite(
  q: (sql: string, params: unknown[]) => Promise<RowDataPacket[]>,
  user: AuthUser,
  table: string,
  id: string,
  row: Record<string, unknown>,
  exists: boolean,
): Promise<boolean> {
  if (user.role === 'ADMIN') return true;
  const clients = myClientsSql(user);
  const visits = myVisitsSql(user);
  const seesClient = async (clientId: unknown) =>
    typeof clientId === 'string' && (await q(`SELECT 1 FROM clients WHERE id = ? AND id IN ${clients.sql} LIMIT 1`, [clientId, ...clients.params])).length > 0;
  const seesVisit = async (visitId: unknown) =>
    typeof visitId === 'string' && (await q(`SELECT 1 FROM visits WHERE id = ? AND id IN ${visits.sql} LIMIT 1`, [visitId, ...visits.params])).length > 0;

  if (table === 'clients') return exists ? seesClient(id) : true;
  if (BY_CLIENT.has(table)) {
    if (exists) {
      const [old] = await q(`SELECT client_id FROM \`${table}\` WHERE id = ?`, [id]);
      if (old && old.client_id && !(await seesClient(old.client_id))) return false;
    }
    return 'client_id' in row ? seesClient(row.client_id) : true;
  }
  if (BY_VISIT.has(table)) {
    if (exists) {
      const [old] = await q(`SELECT visit_id FROM \`${table}\` WHERE id = ?`, [id]);
      if (old && !(await seesVisit(old.visit_id))) return false;
    }
    return 'visit_id' in row ? seesVisit(row.visit_id) : true;
  }
  return true;
}
