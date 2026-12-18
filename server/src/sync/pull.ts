import type { RowDataPacket } from 'mysql2/promise';
import { db } from '../lib/db.js';
import { serializeRow, toSqlDateTime } from '../lib/time.js';
import type { AuthUser } from '../lib/auth.js';
import { SYNC_TABLES, TABLE_ORDER } from './tables.js';

const PAGE = 500;

/**
 * What a caseworker can see: clients in their area, clients they created, and clients with a visit assigned to them.
 * Admins see everything. Phones never download the whole archive.
 */
function scope(table: string, user: AuthUser): { where: string; params: unknown[] } {
  if (user.role === 'ADMIN') return { where: '1 = 1', params: [] };
  const myClients = `(SELECT c.id FROM clients c WHERE c.area = ? OR c.created_by = ?
                      UNION SELECT v.client_id FROM visits v WHERE v.staff_id = ?)`;
  const clientParams = [user.area, user.id, user.id];
  const myVisits = `(SELECT v.id FROM visits v WHERE v.staff_id = ? OR v.created_by = ? OR v.client_id IN ${myClients})`;
  const visitParams = [user.id, user.id, ...clientParams];
  switch (table) {
    case 'clients':
      return { where: `t.id IN ${myClients}`, params: clientParams };
    case 'family_members':
    case 'media':
      return { where: `t.client_id IN ${myClients}`, params: clientParams };
    case 'visits':
      return { where: `t.id IN ${myVisits}`, params: visitParams };
    case 'report_reviews':
      // So a caseworker sees why their report came back.
      return { where: `t.report_id IN (SELECT r.id FROM reports r WHERE r.staff_id = ? OR r.visit_id IN ${myVisits})`, params: [user.id, ...visitParams] };
    case 'events':
      // Meetings and events they are invited to.
      return { where: `t.id IN (SELECT es.event_id FROM event_staff es WHERE es.staff_id = ? AND es.deleted_at IS NULL)`, params: [user.id] };
    case 'event_staff':
      return { where: `t.staff_id = ?`, params: [user.id] };
    case 'donors':
    case 'donations':
    case 'volunteers':
    case 'event_volunteers':
      return { where: '1 = 0', params: [] };
    default:
      return { where: `t.visit_id IN ${myVisits}`, params: visitParams };
  }
}

export interface PullResult {
  serverTime: string;
  hasMore: boolean;
  changes: Record<string, Record<string, unknown>[]>;
  staff: Record<string, unknown>[];
}

export async function pullChanges(user: AuthUser, since: string | undefined): Promise<PullResult> {
  const sinceSql = toSqlDateTime(since ?? '1970-01-01T00:00:00.000Z');
  // Take the clock before reading so rows written during the read are fetched next time.
  const [[clock]] = await db().query<RowDataPacket[]>(`SELECT UTC_TIMESTAMP(3) AS now`);
  let serverTime: string = new Date(clock.now).toISOString();
  let hasMore = false;
  const changes: PullResult['changes'] = {};

  for (const name of TABLE_ORDER) {
    const table = SYNC_TABLES[name];
    const { where, params } = scope(name, user);
    const [rows] = await db().query<RowDataPacket[]>(
      `SELECT t.* FROM \`${name}\` t WHERE t.server_updated_at > ? AND ${where}
       ORDER BY t.server_updated_at ASC LIMIT ${PAGE + 1}`,
      [sinceSql, ...params],
    );
    if (rows.length > PAGE) {
      hasMore = true;
      rows.length = PAGE;
      const last = new Date(rows[rows.length - 1].server_updated_at).toISOString();
      if (last < serverTime) serverTime = last;
    }
    changes[name] = rows.map((r) => {
      const { server_updated_at: _ignored, ...rest } = r;
      return serializeRow(rest, table.dateOnly);
    });
  }

  // Admins also get each account's sign-in email and whether it is switched on, for the social worker screens.
  const staffCols = user.role === 'ADMIN' ? 'id, name, role, area, branch, phone, staff_no, email, active' : 'id, name, role, area, branch, phone, staff_no';
  const [staff] = await db().query<RowDataPacket[]>(`SELECT ${staffCols} FROM staff`);
  return { serverTime, hasMore, changes, staff: staff.map((s) => ({ ...s })) };
}
