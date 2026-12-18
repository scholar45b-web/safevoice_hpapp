import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { saveRow, setMediaLocal } from '@/db/repo';
import type { MediaKind } from '@/db/types';

export interface CapturedFile {
  uri: string;
  mimeType: string | null;
  size: number | null;
  name: string | null;
}

export class CaptureError extends Error {}

/** Opens the camera for a photo (also used to photograph paper forms) or a short video. */
export async function openCamera(mode: 'photo' | 'video'): Promise<CapturedFile | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) throw new CaptureError('Camera permission is off. Turn it on in Android Settings › Apps › SafeVoice.');
  const res = await ImagePicker.launchCameraAsync({
    mediaTypes: mode === 'photo' ? ['images'] : ['videos'],
    quality: 0.7, // smaller files upload faster on a weak rural signal
    videoMaxDuration: 180,
    exif: false, // no GPS or device details embedded in the file
  });
  if (res.canceled || !res.assets[0]) return null;
  const a = res.assets[0];
  return { uri: a.uri, mimeType: a.mimeType ?? null, size: a.fileSize ?? null, name: a.fileName ?? null };
}

/** Pick a photo already on the phone (gallery), for admin photos of donations and drives. */
export async function pickPhoto(): Promise<CapturedFile | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, exif: false });
  if (res.canceled || !res.assets[0]) return null;
  const a = res.assets[0];
  return { uri: a.uri, mimeType: a.mimeType ?? null, size: a.fileSize ?? null, name: a.fileName ?? null };
}

/** Attach an existing observation document: a PDF, Word file or a picture already on the phone. */
export async function pickDocument(): Promise<CapturedFile | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/*', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'],
    copyToCacheDirectory: true,
  });
  if (res.canceled || !res.assets[0]) return null;
  const a = res.assets[0];
  return { uri: a.uri, mimeType: a.mimeType ?? null, size: a.size ?? null, name: a.name };
}

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/heic': '.heic', 'image/webp': '.webp',
  'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/3gpp': '.3gp', 'video/webm': '.webm',
  'application/pdf': '.pdf', 'text/plain': '.txt', 'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

export function extensionFor(file: CapturedFile, kind: MediaKind): string {
  const fromName = (file.name ?? file.uri).match(/\.[a-z0-9]{2,4}$/i)?.[0]?.toLowerCase();
  if (fromName) return fromName === '.jpeg' ? '.jpg' : fromName;
  return (file.mimeType && EXT_BY_MIME[file.mimeType]) ?? (kind === 'VIDEO' ? '.mp4' : kind === 'PHOTO' ? '.jpg' : '.pdf');
}

export interface SaveMediaInput {
  /** Null for an admin photo, which belongs to an event or a donation instead. */
  clientId: string | null;
  eventId?: string | null;
  donationId?: string | null;
  visitId: string | null;
  kind: MediaKind;
  file: CapturedFile;
  caption: string | null;
  blurFaces: boolean;
  consentId: string | null;
}

/**
 * Keep the file in app documents (Android may clear the cache before it uploads) and save its row in one go,
 * so it shows in the client's file at once as "waiting to upload". Upload happens in the sync engine.
 */
export async function saveMedia(input: SaveMediaInput): Promise<{ id: string; uri: string }> {
  const dir = new Directory(Paths.document, 'media');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const id = await saveRow('media', {
    client_id: input.clientId,
    visit_id: input.visitId,
    event_id: input.eventId ?? null,
    donation_id: input.donationId ?? null,
    kind: input.kind,
    caption: input.caption,
    mime_type: input.file.mimeType,
    size_bytes: input.file.size,
    blur_faces: input.blurFaces ? 1 : 0,
    consent_id: input.consentId,
  });
  const dest = new File(dir, `${id}${extensionFor(input.file, input.kind)}`);
  await new File(input.file.uri).copy(dest);
  await setMediaLocal(id, dest.uri);
  return { id, uri: dest.uri };
}
