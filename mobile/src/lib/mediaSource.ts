import type { ImageURISource } from 'react-native';
import { apiConfigured, apiUrl, getApiToken } from '@/api/client';
import type { Media } from '@/db/types';

const IMAGE_FILE = /\.(jpg|jpeg|png|heic|webp)$/i;

/** True when this item can be shown as a picture (a photo, or a document that is an image). */
export function isPicture(m: Pick<Media, 'kind' | 'local_uri' | 'file_path'>): boolean {
  if (m.kind === 'PHOTO') return true;
  if (m.kind !== 'DOCUMENT') return false;
  return IMAGE_FILE.test(m.local_uri ?? m.file_path ?? '');
}

/**
 * Where to load a picture from: this phone's own copy, or else the server's copy (signed in, so the request
 * carries the token). A photo waiting for its faces to be blurred is never loaded from the server: the server
 * refuses it until the blur is burned in, and then its copy is already blurred.
 */
export function pictureSource(m: Pick<Media, 'id' | 'kind' | 'local_uri' | 'file_path' | 'blur_faces' | 'blurred_at'>): ImageURISource | null {
  if (!isPicture(m)) return null;
  if (m.local_uri) return { uri: m.local_uri };
  if (!m.file_path || !apiConfigured()) return null;
  if (m.kind === 'PHOTO' && m.blur_faces && !m.blurred_at) return null;
  const token = getApiToken();
  return { uri: apiUrl(`/uploads/media/${m.id}`), headers: token ? { Authorization: `Bearer ${token}` } : undefined };
}

/** The server's copy of a blurred photo is already blurred, so it is shown as it is. */
export const fromServer = (m: Pick<Media, 'local_uri'>): boolean => !m.local_uri;
