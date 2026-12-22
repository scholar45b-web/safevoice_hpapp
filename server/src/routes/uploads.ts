import { Router } from 'express';
import multer from 'multer';
import os from 'node:os';
import path from 'node:path';
import type { RowDataPacket } from 'mysql2/promise';
import { db } from '../lib/db.js';
import { nowSql } from '../lib/time.js';
import { storage } from '../lib/storage.js';
import { HttpError } from '../middleware/errors.js';
import { currentUser } from '../middleware/auth.js';
import { canSeeMedia, canSeeRecording } from '../lib/access.js';
import { blurStoredPhoto } from '../lib/mediaBlur.js';

export const uploadsRouter = Router();

const upload = multer({ dest: os.tmpdir(), limits: { fileSize: 200 * 1024 * 1024 } });
const AUDIO_EXT = new Set(['.m4a', '.aac', '.mp4', '.3gp', '.wav', '.webm', '.caf']);
/** Photos, videos and observation documents (scans, PDFs) for the client's file. */
const MEDIA_EXT: Record<string, Set<string>> = {
  PHOTO: new Set(['.jpg', '.jpeg', '.png', '.heic', '.webp']),
  VIDEO: new Set(['.mp4', '.mov', '.3gp', '.webm', '.mkv']),
  DOCUMENT: new Set(['.pdf', '.jpg', '.jpeg', '.png', '.heic', '.webp', '.doc', '.docx', '.txt']),
};

/** Upload the audio file for a recording row that has already been pushed. */
uploadsRouter.post('/recording/:id', upload.single('file'), async (req, res) => {
  const id = String(req.params.id);
  if (!req.file) throw new HttpError(400, 'Attach the audio as form field "file"');
  const [rows] = await db().query<RowDataPacket[]>(`SELECT id, visit_id, created_by FROM recordings WHERE id = ?`, [id]);
  // Someone who may not see this visit gets the same answer as for a recording that doesn't exist.
  if (!rows[0] || !(await canSeeRecording(currentUser(req), rows[0] as { visit_id: string; created_by: string | null }))) {
    throw new HttpError(404, 'Push the recording row before uploading its file');
  }
  const ext = path.extname(req.file.originalname).toLowerCase() || '.m4a';
  if (!AUDIO_EXT.has(ext)) throw new HttpError(400, `Unsupported audio type ${ext}`);
  const key = await storage.save(req.file.path, `recordings/${rows[0].visit_id}/${id}${ext}`);
  await db().query(`UPDATE recordings SET file_path = ?, server_updated_at = ? WHERE id = ?`, [key, nowSql(), id]);
  res.json({ id, file_path: key });
});

/** Stream a stored recording back (for playback on another device or the admin view). */
uploadsRouter.get('/recording/:id', async (req, res) => {
  const [rows] = await db().query<RowDataPacket[]>(`SELECT file_path, visit_id, created_by FROM recordings WHERE id = ?`, [req.params.id]);
  if (!rows[0]?.file_path || !(await canSeeRecording(currentUser(req), rows[0] as { visit_id: string; created_by: string | null }))) {
    throw new HttpError(404, 'No audio uploaded yet');
  }
  res.sendFile(storage.absolutePath(rows[0].file_path), { dotfiles: 'allow' });
});

/** Upload the file for a media row (photo, video or document) that has already been pushed. */
uploadsRouter.post('/media/:id', upload.single('file'), async (req, res) => {
  const id = String(req.params.id);
  if (!req.file) throw new HttpError(400, 'Attach the file as form field "file"');
  const [rows] = await db().query<RowDataPacket[]>(`SELECT id, client_id, visit_id, kind, blur_faces, created_by FROM media WHERE id = ?`, [id]);
  if (!rows[0] || !(await canSeeMedia(currentUser(req), rows[0] as { client_id: string | null; visit_id: string | null; created_by: string | null }))) {
    throw new HttpError(404, 'Push the media row before uploading its file');
  }
  const ext = path.extname(req.file.originalname).toLowerCase();
  if (!MEDIA_EXT[rows[0].kind as string]?.has(ext)) throw new HttpError(400, `Unsupported ${String(rows[0].kind).toLowerCase()} type ${ext || '(none)'}`);
  // Admin photos (a donation or an event) have no client: they go under media/admin.
  const key = await storage.save(req.file.path, `media/${rows[0].client_id ?? 'admin'}/${id}${ext}`);
  await db().query(`UPDATE media SET file_path = ?, size_bytes = ?, blurred_at = NULL, server_updated_at = ? WHERE id = ?`, [key, req.file.size, nowSql(), id]);
  // A photo the client wants faces blurred in is blurred before anyone can open it from the server.
  let blur = null;
  if (rows[0].kind === 'PHOTO' && rows[0].blur_faces) {
    try {
      blur = await blurStoredPhoto(id);
    } catch {
      // Never keep a photo we could not blur: take it off the server and tell the phone.
      await storage.remove(key);
      await db().query(`UPDATE media SET file_path = NULL, server_updated_at = ? WHERE id = ?`, [nowSql(), id]);
      throw new HttpError(422, 'Could not read this photo to blur the faces. Take it again.');
    }
  }
  res.json({ id, file_path: key, ...(blur ? { blurred: blur } : {}) });
});

/**
 * Stream a stored media file back. blur_faces travels with the row so viewers show it blurred.
 * X-Blurred is 1 once the blur is burned into the stored photo itself.
 */
uploadsRouter.get('/media/:id', async (req, res) => {
  const [rows] = await db().query<RowDataPacket[]>(
    `SELECT file_path, kind, blur_faces, blurred_at, client_id, visit_id, created_by FROM media WHERE id = ? AND deleted_at IS NULL`,
    [req.params.id],
  );
  if (!rows[0]?.file_path || !(await canSeeMedia(currentUser(req), rows[0] as { client_id: string | null; visit_id: string | null; created_by: string | null }))) {
    throw new HttpError(404, 'No file uploaded yet');
  }
  if (rows[0].kind === 'PHOTO' && rows[0].blur_faces && !rows[0].blurred_at) throw new HttpError(409, 'This photo is still being blurred. Try again in a minute.');
  res.setHeader('X-Blur-Faces', rows[0].blur_faces ? '1' : '0');
  res.setHeader('X-Blurred', rows[0].blurred_at ? '1' : '0');
  res.sendFile(storage.absolutePath(rows[0].file_path), { dotfiles: 'allow' });
});
