import { Router } from 'express';
import bcrypt from 'bcryptjs';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { signToken } from '../lib/auth.js';
import { nowSql } from '../lib/time.js';
import { HttpError } from '../middleware/errors.js';
import { currentUser, requireAuth } from '../middleware/auth.js';

export const authRouter = Router();

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

function publicStaff(row: RowDataPacket) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    area: row.area,
    branch: row.branch,
    phone: row.phone,
    staff_no: row.staff_no,
  };
}

authRouter.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const [rows] = await db().query<RowDataPacket[]>(`SELECT * FROM staff WHERE email = ?`, [email.toLowerCase()]);
  const staff = rows[0];
  if (!staff || !(await bcrypt.compare(password, staff.password_hash))) {
    throw new HttpError(401, 'Wrong email or password');
  }
  if (staff.active === 0) throw new HttpError(403, 'This account is switched off. Ask the Hope Place admin.');
  const token = signToken({ id: staff.id, role: staff.role, area: staff.area });
  res.json({ token, staff: publicStaff(staff) });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const [rows] = await db().query<RowDataPacket[]>(`SELECT * FROM staff WHERE id = ?`, [currentUser(req).id]);
  if (!rows[0]) throw new HttpError(404, 'Staff not found');
  res.json({ staff: publicStaff(rows[0]) });
});

/** Anyone signed in can change their own password, by typing the current one first. */
authRouter.post('/password', requireAuth, async (req, res) => {
  const body = z
    .object({ current_password: z.string().min(1), new_password: z.string().min(8, 'Use at least 8 characters').max(100) })
    .parse(req.body);
  const me = currentUser(req);
  const [rows] = await db().query<RowDataPacket[]>(`SELECT password_hash FROM staff WHERE id = ?`, [me.id]);
  if (!rows[0] || !(await bcrypt.compare(body.current_password, rows[0].password_hash))) {
    throw new HttpError(400, 'Your current password is not right');
  }
  await db().query(`UPDATE staff SET password_hash = ?, password_changed_at = ?, password_changed_by = ?, updated_at = ? WHERE id = ?`, [
    await bcrypt.hash(body.new_password, 10),
    nowSql(),
    me.id,
    nowSql(),
    me.id,
  ]);
  await db().query(`INSERT INTO audit_log (staff_id, action, table_name, record_id) VALUES (?, 'change_password', 'staff', ?)`, [me.id, me.id]);
  res.json({ ok: true });
});
