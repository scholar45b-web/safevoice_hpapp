import type { RowDataPacket } from 'mysql2/promise';
import { db } from './db.js';
import { nowSql } from './time.js';
import { storage } from './storage.js';
import { blurPhoto, parseRegions, type BlurMethod } from './blur.js';

/**
 * Burn the blur into a stored photo whose client asked for faces to be blurred, then set blurred_at.
 * Returns how it was blurred, or null when there is nothing to do (no file yet, not a photo, no blur asked).
 * The original is replaced, so the unblurred photo is only ever kept on the caseworker's phone.
 */
export async function blurStoredPhoto(id: string): Promise<BlurMethod | null> {
  const [rows] = await db().query<RowDataPacket[]>(
    `SELECT file_path, kind, blur_faces, blur_regions FROM media WHERE id = ? AND deleted_at IS NULL`,
    [id],
  );
  const row = rows[0];
  if (!row?.file_path || row.kind !== 'PHOTO' || !row.blur_faces) return null;
  const method = await blurPhoto(storage.absolutePath(row.file_path), parseRegions(row.blur_regions));
  await db().query(`UPDATE media SET blurred_at = ?, server_updated_at = ? WHERE id = ?`, [nowSql(), nowSql(), id]);
  return method;
}
