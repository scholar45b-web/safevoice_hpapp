import { Router } from 'express';
import bcrypt from 'bcryptjs';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { signToken } from '../lib/auth.js';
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
