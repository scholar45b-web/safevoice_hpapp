import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { withTransaction } from '../lib/db.js';
import { nowSql, toSqlDateTime } from '../lib/time.js';
import type { AuthUser } from '../lib/auth.js';
import { ADMIN_ONLY, SYNC_TABLES, type SyncTable } from './tables.js';
import { blurStoredPhoto } from '../lib/mediaBlur.js';
import { mayWrite } from '../lib/access.js';

export const pushSchema = z.object({
  changes: z
    .array(
      z.object({
        table: z.string(),
        op: z.enum(['upsert', 'delete']),
        row: z.record(z.string(), z.unknown()).and(z.object({ id: z.string().uuid(), updated_at: z.string() })),
      }),
    )
    .max(500),
});

export type PushBody = z.infer<typeof pushSchema>;

export interface PushResult {
  applied: string[];
  skipped: string[];
  rejected: { id: string; reason: string }[];
  assigned: Record<string, string>;
}

function toSqlValue(table: SyncTable, column: string, value: unknown): unknown {
  if (value === undefined) return null;
  if (table.dateTimes.includes(column)) return toSqlDateTime(value as string | null);
  if (table.dateOnly.includes(column)) return value ? String(value).slice(0, 10) : null;
  if (table.booleans.includes(column)) return value ? 1 : 0;
  if (Array.isArray(value) || (value !== null && typeof value === 'object')) return JSON.stringify(value);
  return value;
}

async function nextClientNo(conn: PoolConnection): Promise<string> {
  await conn.query(`INSERT IGNORE INTO sequences (name, value) VALUES ('client_no', 0)`);
  const [rows] = await conn.query<RowDataPacket[]>(`SELECT value FROM sequences WHERE name = 'client_no' FOR UPDATE`);
  // Never reuse a number already taken (for example by imported records).
  const [maxRows] = await conn.query<RowDataPacket[]>(
    `SELECT MAX(CAST(SUBSTRING(client_no, 4) AS UNSIGNED)) AS maxNo FROM clients WHERE client_no LIKE 'SV-%'`,
  );
  const next = Math.max(Number(rows[0]?.value ?? 0), Number(maxRows[0]?.maxNo ?? 0)) + 1;
  await conn.query(`UPDATE sequences SET value = ? WHERE name = 'client_no'`, [next]);
  return `SV-${String(next).padStart(4, '0')}`;
}

/**
 * Apply one change. Last-write-wins on updated_at (the time the user made the change).
 * Each change runs in its own transaction so one bad row never blocks the rest.
 */
async function applyChange(
  user: AuthUser,
  change: PushBody['changes'][number],
  result: PushResult,
  reblur: string[],
): Promise<void> {
  const table = SYNC_TABLES[change.table];
  const id = change.row.id;
  if (!table) {
    result.rejected.push({ id, reason: `unknown table ${change.table}` });
    return;
  }
  if (ADMIN_ONLY.has(table.name) && user.role !== 'ADMIN') {
    result.rejected.push({ id, reason: 'admin_only' });
    return;
  }

  await withTransaction(async (conn) => {
    const [existing] = await conn.query<RowDataPacket[]>(
      `SELECT updated_at, created_by${table.name === 'media' ? ', file_path, blur_regions, client_id' : ''} FROM \`${table.name}\` WHERE id = ? FOR UPDATE`,
      [id],
    );
    const incomingUpdated = new Date(change.row.updated_at);
    if (existing[0] && new Date(existing[0].updated_at) > incomingUpdated) {
      result.skipped.push(id);
      return;
    }

    // A caseworker writes only to clients and visits they can see (admin photos are checked further down).
    const adminPhotoRow = table.name === 'media' && (existing[0] ? !existing[0].client_id : !change.row.client_id);
    if (adminPhotoRow && user.role !== 'ADMIN') {
      // A photo with no client belongs to a donation or an event: only an admin adds or changes those.
      result.rejected.push({ id, reason: 'admin_only' });
      return;
    }
    if (!adminPhotoRow) {
      const q = async (sql: string, params: unknown[]) => (await conn.query<RowDataPacket[]>(sql, params))[0];
      if (!(await mayWrite(q, user, table.name, id, change.row, !!existing[0]))) {
        result.rejected.push({ id, reason: 'not_yours' });
        return;
      }
    }

    if (change.op === 'delete') {
      if (existing[0]) {
        await conn.query(
          `UPDATE \`${table.name}\` SET deleted_at = ?, updated_at = ?, updated_by = ?, server_updated_at = ? WHERE id = ?`,
          [toSqlDateTime(change.row.updated_at), toSqlDateTime(change.row.updated_at), user.id, nowSql(), id],
        );
      }
      result.applied.push(id);
      return;
    }

    if (table.name === 'clients' && change.row.ic_no) {
      const [dupes] = await conn.query<RowDataPacket[]>(
        `SELECT id, client_no FROM clients WHERE ic_no = ? AND id <> ? AND deleted_at IS NULL`,
        [change.row.ic_no, id],
      );
      if (dupes[0]) {
        result.rejected.push({ id, reason: `duplicate_ic:${dupes[0].client_no ?? dupes[0].id}` });
        return;
      }
    }

    // Only an admin marks a report read, approves or rejects it; a caseworker can draft, send, and send again
    // after a reject. A caseworker's copy that still says APPROVED or REJECTED leaves the status as the server has it.
    if (table.name === 'reports' && user.role !== 'ADMIN') {
      if (change.row.status === 'READ') change.row.status = 'SENT';
      if (change.row.status === 'APPROVED' || change.row.status === 'REJECTED') delete change.row.status;
      delete change.row.read_at;
      delete change.row.read_by;
      delete change.row.reviewed_by;
      delete change.row.reviewed_at;
      delete change.row.review_note;
    }
    // A reject always needs a reason, so the caseworker can answer the client (the database checks this too).
    const rejecting =
      (table.name === 'reports' && change.row.status === 'REJECTED' && !String(change.row.review_note ?? '').trim()) ||
      (table.name === 'report_reviews' && change.row.action === 'REJECT' && !String(change.row.reason ?? '').trim());
    if (rejecting) {
      result.rejected.push({ id, reason: 'reject_needs_reason' });
      return;
    }

    const columns = table.writable.filter((c) => c in change.row || c === 'updated_by');
    const values = columns.map((c) => (c === 'updated_by' ? user.id : toSqlValue(table, c, change.row[c])));
    if (!existing[0] && !columns.includes('created_by')) {
      columns.push('created_by');
      values.push(user.id);
    }
    // Always send created_at: MySQL strict mode checks NOT NULL on the INSERT half even when the row exists.
    // It is left out of the UPDATE clause below, so an existing created_at never changes.
    if (!columns.includes('created_at')) {
      columns.push('created_at');
      values.push(toSqlDateTime(change.row.updated_at));
    }
    columns.push('server_updated_at');
    values.push(nowSql());

    const keep = (c: string) => c !== 'id' && c !== 'created_by' && c !== 'created_at';
    if (existing[0]) {
      // A row the server already has is updated in place, so a change that sends only some columns works in
      // strict mode too: an INSERT would first need every required column, even ones that are not changing.
      const sets = columns.filter(keep);
      await conn.query(
        `UPDATE \`${table.name}\` SET ${sets.map((c) => `\`${c}\` = ?`).join(', ')} WHERE id = ?`,
        [...sets.map((c) => values[columns.indexOf(c)]), id],
      );
    } else {
      const placeholders = columns.map(() => '?').join(', ');
      const updates = columns
        .filter(keep)
        .map((c) => `\`${c}\` = VALUES(\`${c}\`)`)
        .join(', ');
      await conn.query(
        `INSERT INTO \`${table.name}\` (${columns.map((c) => `\`${c}\``).join(', ')}) VALUES (${placeholders})
         ON DUPLICATE KEY UPDATE ${updates}`,
        values,
      );
    }

    // Boxes marked after the photo was already uploaded: blur those too once this change is saved.
    if (
      table.name === 'media' &&
      existing[0]?.file_path &&
      change.row.blur_regions != null &&
      toSqlValue(table, 'blur_regions', change.row.blur_regions) !== existing[0].blur_regions
    ) {
      reblur.push(id);
    }

    if (table.name === 'clients') {
      const [rows] = await conn.query<RowDataPacket[]>(`SELECT client_no FROM clients WHERE id = ?`, [id]);
      let clientNo = rows[0]?.client_no as string | null;
      if (!clientNo) {
        clientNo = await nextClientNo(conn);
        await conn.query(`UPDATE clients SET client_no = ? WHERE id = ?`, [clientNo, id]);
      }
      result.assigned[id] = clientNo;
    }

    await conn.query(`INSERT INTO audit_log (staff_id, action, table_name, record_id) VALUES (?, ?, ?, ?)`, [
      user.id,
      existing[0] ? 'update' : 'create',
      table.name,
      id,
    ]);
    result.applied.push(id);
  });
}

export async function applyPush(user: AuthUser, body: PushBody): Promise<PushResult> {
  const result: PushResult = { applied: [], skipped: [], rejected: [], assigned: {} };
  const reblur: string[] = [];
  for (const change of body.changes) {
    try {
      await applyChange(user, change, result, reblur);
    } catch (err) {
      result.rejected.push({ id: change.row.id, reason: err instanceof Error ? err.message : 'error' });
    }
  }
  for (const id of reblur) {
    try {
      await blurStoredPhoto(id);
    } catch (err) {
      console.error(`Could not blur photo ${id}`, err);
    }
  }
  return result;
}
