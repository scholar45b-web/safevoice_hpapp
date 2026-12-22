import { randomUUID } from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { nowSql } from '../lib/time.js';
import { HttpError } from '../middleware/errors.js';
import { currentUser } from '../middleware/auth.js';

/**
 * Admin only: Hope Place staff accounts. Sign-in details live on the server (never on phones), so these need signal.
 * Every change is written to audit_log with the admin who made it.
 */
export const staffRouter = Router();

function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (currentUser(req).role !== 'ADMIN') return next(new HttpError(403, 'Only an admin can manage staff accounts'));
  next();
}
staffRouter.use(requireAdmin);

const PASSWORD = z.string().min(8, 'Use at least 8 characters').max(100);
const details = {
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(190),
  // Every social worker needs a phone number the office can reach (9 to 15 digits).
  phone: z
    .string()
    .trim()
    .max(40)
    .refine((v) => /^\+?[\d\s-]+$/.test(v) && (v.match(/\d/g)?.length ?? 0) >= 9 && (v.match(/\d/g)?.length ?? 0) <= 15, 'Enter a phone number with at least 9 digits'),
  area: z.string().trim().max(120).nullable(),
  branch: z.string().trim().max(120).nullable(),
  staff_no: z.string().trim().max(40).nullable(),
};

function publicStaff(row: RowDataPacket) {
  const { password_hash: _hidden, ...rest } = row;
  return { ...rest, active: Boolean(row.active) };
}

async function audit(adminId: string, action: string, staffId: string): Promise<void> {
  await db().query(`INSERT INTO audit_log (staff_id, action, table_name, record_id) VALUES (?, ?, 'staff', ?)`, [adminId, action, staffId]);
}

async function emailTaken(email: string, exceptId: string | null): Promise<boolean> {
  const [rows] = await db().query<RowDataPacket[]>(`SELECT id FROM staff WHERE email = ? AND id <> ?`, [email, exceptId ?? '']);
  return rows.length > 0;
}

staffRouter.get('/', async (_req, res) => {
  const [rows] = await db().query<RowDataPacket[]>(
    `SELECT id, name, email, role, active, area, branch, phone, staff_no, password_changed_at FROM staff ORDER BY name LIMIT 500`,
  );
  res.json({ staff: rows.map(publicStaff) });
});

/** A new caseworker account with a first password, which the admin passes on in person. */
staffRouter.post('/', async (req, res) => {
  const body = z
    .object({ ...details, role: z.enum(['CASEWORKER', 'ADMIN']).default('CASEWORKER'), password: PASSWORD })
    .parse(req.body);
  if (await emailTaken(body.email, null)) throw new HttpError(409, 'Another account already uses this email');
  const id = randomUUID();
  const admin = currentUser(req);
  await db().query(
    `INSERT INTO staff (id, name, email, password_hash, role, area, branch, phone, staff_no, password_changed_at, password_changed_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, body.name, body.email, await bcrypt.hash(body.password, 10), body.role, body.area, body.branch, body.phone, body.staff_no, nowSql(), admin.id],
  );
  await audit(admin.id, 'create', id);
  const [rows] = await db().query<RowDataPacket[]>(`SELECT * FROM staff WHERE id = ?`, [id]);
  res.status(201).json({ staff: publicStaff(rows[0]) });
});

/** Change personal details, the sign-in email, or switch the account off and on. */
staffRouter.patch('/:id', async (req, res) => {
  const body = z.object({ ...details, active: z.boolean() }).partial().parse(req.body);
  const id = req.params.id;
  const admin = currentUser(req);
  if (body.active === false && id === admin.id) throw new HttpError(400, "You can't switch off your own account");
  if (body.email && (await emailTaken(body.email, id))) throw new HttpError(409, 'Another account already uses this email');
  const cols = Object.keys(body) as (keyof typeof body)[];
  if (cols.length) {
    const [result] = await db().query<RowDataPacket[]>(
      `UPDATE staff SET ${cols.map((c) => `\`${c}\` = ?`).join(', ')}, updated_at = ? WHERE id = ?`,
      [...cols.map((c) => (c === 'active' ? (body.active ? 1 : 0) : body[c])), nowSql(), id],
    );
    if ((result as unknown as { affectedRows: number }).affectedRows === 0) throw new HttpError(404, 'Staff not found');
    await audit(admin.id, body.email ? 'change_email' : body.active === undefined ? 'update' : body.active ? 'switch_on' : 'switch_off', id);
  }
  const [rows] = await db().query<RowDataPacket[]>(`SELECT * FROM staff WHERE id = ?`, [id]);
  if (!rows[0]) throw new HttpError(404, 'Staff not found');
  res.json({ staff: publicStaff(rows[0]) });
});

/** Set a new password (for example a temporary one after the worker forgot theirs). */
staffRouter.post('/:id/password', async (req, res) => {
  const { password } = z.object({ password: PASSWORD }).parse(req.body);
  const id = req.params.id;
  const admin = currentUser(req);
  const [result] = await db().query<RowDataPacket[]>(
    `UPDATE staff SET password_hash = ?, password_changed_at = ?, password_changed_by = ?, updated_at = ? WHERE id = ?`,
    [await bcrypt.hash(password, 10), nowSql(), admin.id, nowSql(), id],
  );
  if ((result as unknown as { affectedRows: number }).affectedRows === 0) throw new HttpError(404, 'Staff not found');
  await audit(admin.id, 'reset_password', id);
  res.json({ ok: true });
});
