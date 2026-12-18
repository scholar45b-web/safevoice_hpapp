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
 * May this person open the file of this photo, video or document? A photo with no client belongs to a donation or
 * an event: admins only. The person who added the row may always reach its file (for the upload itself).
 */
export async function canSeeMedia(user: AuthUser, row: { client_id: string | null; created_by: string | null }): Promise<boolean> {
  if (user.role === 'ADMIN') return true;
  if (!row.client_id) return false;
  if (row.created_by === user.id) return true;
  const mine = myClientsSql(user);
  return exists(`SELECT 1 FROM clients WHERE id = ? AND id IN ${mine.sql} LIMIT 1`, [row.client_id, ...mine.params]);
}

/** May this person open the sound file of this recording? Same rule, through the recording's visit. */
export async function canSeeRecording(user: AuthUser, row: { visit_id: string; created_by: string | null }): Promise<boolean> {
  if (user.role === 'ADMIN') return true;
  if (row.created_by === user.id) return true;
  const mine = myVisitsSql(user);
  return exists(`SELECT 1 FROM visits WHERE id = ? AND id IN ${mine.sql} LIMIT 1`, [row.visit_id, ...mine.params]);
}
