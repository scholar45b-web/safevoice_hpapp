import { copyFile, mkdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';

/** rename() can't cross disks (in Docker the temp folder and the uploads volume are different), so copy then delete. */
export async function moveFile(from: string, to: string): Promise<void> {
  try {
    await rename(from, to);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EXDEV') throw err;
    await copyFile(from, to);
    await rm(from, { force: true });
  }
}

/**
 * File storage behind one small interface. Today files live on disk under UPLOAD_DIR.
 * To move to S3-compatible storage later, replace this file only.
 */
export const storage = {
  async save(tempPath: string, key: string): Promise<string> {
    const target = path.resolve(config.uploadDir, key);
    await mkdir(path.dirname(target), { recursive: true });
    await moveFile(tempPath, target);
    return key;
  },
  absolutePath(key: string): string {
    const root = path.resolve(config.uploadDir);
    const target = path.resolve(root, key);
    if (!target.startsWith(root + path.sep)) throw new Error('Invalid storage key');
    return target;
  },
  async remove(key: string): Promise<void> {
    await rm(this.absolutePath(key), { force: true });
  },
};
