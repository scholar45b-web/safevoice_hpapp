import { Router } from 'express';
import multer from 'multer';
import os from 'node:os';
import path from 'node:path';
import type { RowDataPacket } from 'mysql2/promise';
import { db } from '../lib/db.js';
import { nowSql } from '../lib/time.js';
import { storage } from '../lib/storage.js';
import { HttpError } from '../middleware/errors.js';

export const uploadsRouter = Router();

const upload = multer({ dest: os.tmpdir(), limits: { fileSize: 200 * 1024 * 1024 } });
const AUDIO_EXT = new Set(['.m4a', '.aac', '.mp4', '.3gp', '.wav', '.webm', '.caf']);

/** Upload the audio file for a recording row that has already been pushed. */
uploadsRouter.post('/recording/:id', upload.single('file'), async (req, res) => {
  const id = String(req.params.id);
  if (!req.file) throw new HttpError(400, 'Attach the audio as form field "file"');
  const [rows] = await db().query<RowDataPacket[]>(`SELECT id, visit_id FROM recordings WHERE id = ?`, [id]);
  if (!rows[0]) throw new HttpError(404, 'Push the recording row before uploading its file');
  const ext = path.extname(req.file.originalname).toLowerCase() || '.m4a';
  if (!AUDIO_EXT.has(ext)) throw new HttpError(400, `Unsupported audio type ${ext}`);
  const key = await storage.save(req.file.path, `recordings/${rows[0].visit_id}/${id}${ext}`);
  await db().query(`UPDATE recordings SET file_path = ?, server_updated_at = ? WHERE id = ?`, [key, nowSql(), id]);
  res.json({ id, file_path: key });
});

/** Stream a stored recording back (for playback on another device or the admin view). */
uploadsRouter.get('/recording/:id', async (req, res) => {
  const [rows] = await db().query<RowDataPacket[]>(`SELECT file_path FROM recordings WHERE id = ?`, [req.params.id]);
  if (!rows[0]?.file_path) throw new HttpError(404, 'No audio uploaded yet');
  res.sendFile(storage.absolutePath(rows[0].file_path));
});
