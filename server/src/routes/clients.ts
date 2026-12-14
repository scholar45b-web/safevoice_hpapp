import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { serializeRow } from '../lib/time.js';
import { HttpError } from '../middleware/errors.js';

/** Read-only client lookups for online search across the whole registry (admin view, future web app). */
export const clientsRouter = Router();

const listSchema = z.object({
  search: z.string().trim().optional(),
  area: z.string().trim().optional(),
  status: z.enum(['PENDING', 'ACTIVE', 'REVIEW_DUE', 'INACTIVE', 'APPROVED', 'REJECTED', 'ONE_OFF', 'CLOSED']).optional(),
  /** Archived clients are kept forever but hidden unless asked for. */
  archived: z.enum(['exclude', 'include', 'only']).default('exclude'),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z.string().optional(),
});

clientsRouter.get('/', async (req, res) => {
  const q = listSchema.parse(req.query);
  const where: string[] = ['deleted_at IS NULL'];
  const params: unknown[] = [];
  if (q.search) {
    where.push('(full_name LIKE ? OR client_no LIKE ? OR ic_no LIKE ?)');
    const like = `%${q.search}%`;
    params.push(like, like, like);
  }
  if (q.area) {
    where.push('area = ?');
    params.push(q.area);
  }
  if (q.status) {
    where.push('case_status = ?');
    params.push(q.status);
  }
  if (q.archived === 'exclude') where.push('archived_at IS NULL');
  if (q.archived === 'only') where.push('archived_at IS NOT NULL');
  if (q.cursor) {
    where.push('id > ?');
    params.push(q.cursor);
  }
  const [rows] = await db().query<RowDataPacket[]>(
    `SELECT * FROM clients WHERE ${where.join(' AND ')} ORDER BY id LIMIT ${q.limit + 1}`,
    params,
  );
  const hasMore = rows.length > q.limit;
  const items = rows.slice(0, q.limit).map((r) => serializeRow(r, ['next_review_date']));
  res.json({ items, nextCursor: hasMore ? items[items.length - 1].id : null });
});

clientsRouter.get('/:id', async (req, res) => {
  const [clients] = await db().query<RowDataPacket[]>(`SELECT * FROM clients WHERE id = ?`, [req.params.id]);
  if (!clients[0]) throw new HttpError(404, 'Client not found');
  const [family] = await db().query<RowDataPacket[]>(
    `SELECT * FROM family_members WHERE client_id = ? AND deleted_at IS NULL`,
    [req.params.id],
  );
  const [visits] = await db().query<RowDataPacket[]>(
    `SELECT * FROM visits WHERE client_id = ? AND deleted_at IS NULL ORDER BY visit_date DESC LIMIT 5`,
    [req.params.id],
  );
  res.json({
    client: serializeRow(clients[0], ['next_review_date']),
    family: family.map((r) => serializeRow(r)),
    visits: visits.map((r) => serializeRow(r, ['visit_date'])),
  });
});
