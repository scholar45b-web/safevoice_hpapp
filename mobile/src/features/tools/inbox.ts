import { Directory, File, Paths } from 'expo-file-system';
import { getSetting, listVisitsByDate, saveRow, setMediaLocal, setRecordingLocal, setSetting } from '@/db/repo';
import type { BlurRegion, MediaKind } from '@/db/types';
import { extensionFor, type CapturedFile } from '@/features/media/capture';
import { todayKey } from '@/lib/dates';
import { newId, nowIso } from '@/lib/ids';

/**
 * Tools page: photos, videos, paper forms and voice recordings captured before choosing a client. They wait on
 * this phone in an inbox (files in app documents, list in local settings) and become part of a client's file
 * only when the worker assigns them. Nothing here syncs until then.
 */
export type InboxKind = MediaKind | 'AUDIO';
export interface InboxItem {
  id: string;
  kind: InboxKind;
  uri: string;
  caption: string | null;
  mime: string | null;
  size: number | null;
  createdAt: string;
  durationS?: number;
  /** Faces marked by hand on a photo (fractions of the picture). */
  blurRegions?: BlurRegion[];
}
export interface InboxConsent {
  photos: boolean;
  videos: boolean;
  blurFaces: boolean;
  recording: boolean;
}

const KEY = 'tools.inbox';
const dir = (name: string) => {
  const d = new Directory(Paths.document, name);
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
};

export async function readInbox(): Promise<InboxItem[]> {
  try {
    return JSON.parse((await getSetting(KEY)) ?? '[]') as InboxItem[];
  } catch {
    return [];
  }
}
const writeInbox = (items: InboxItem[]) => setSetting(KEY, JSON.stringify(items));

export async function addInboxFile(kind: MediaKind, file: CapturedFile, caption: string | null): Promise<InboxItem> {
  const id = newId();
  const dest = new File(dir('inbox'), `${id}${extensionFor(file, kind)}`);
  await new File(file.uri).copy(dest);
  const item: InboxItem = { id, kind, uri: dest.uri, caption, mime: file.mimeType, size: file.size, createdAt: nowIso() };
  await writeInbox([...(await readInbox()), item]);
  return item;
}

/** A finished voice recording: kept where visit recordings live, under the id its recordings row will get. */
export async function addInboxRecording(tmpUri: string, durationS: number): Promise<InboxItem> {
  const id = newId();
  const dest = new File(dir('recordings'), `${id}.wav`);
  await new File(tmpUri).move(dest);
  const item: InboxItem = { id, kind: 'AUDIO', uri: dest.uri, caption: null, mime: 'audio/wav', size: null, createdAt: nowIso(), durationS };
  await writeInbox([...(await readInbox()), item]);
  return item;
}

export async function updateInboxItem(id: string, patch: Partial<InboxItem>): Promise<void> {
  await writeInbox((await readInbox()).map((i) => (i.id === id ? { ...i, ...patch } : i)));
}

export async function removeInboxItem(id: string): Promise<void> {
  const items = await readInbox();
  const gone = items.find((i) => i.id === id);
  if (gone) {
    const f = new File(gone.uri);
    if (f.exists) f.delete();
  }
  await writeInbox(items.filter((i) => i.id !== id));
}

/** Today's visit with this client, or a new unplanned one, so consent and recordings have a visit to belong to. */
async function visitFor(clientId: string, address: string | null, staffId: string | null): Promise<string> {
  const today = todayKey();
  const booked = (await listVisitsByDate(today)).find((v) => v.client_id === clientId);
  if (booked) return booked.id;
  return saveRow('visits', {
    client_id: clientId,
    staff_id: staffId,
    visit_date: today,
    time_slot: null,
    address,
    type: 'FOLLOW_UP',
    status: 'CONFIRMED',
    phone_confirmed: 0,
  });
}

/**
 * Moves everything in the inbox into the client's file under today's visit: consent rows first, then each photo,
 * video, form and recording. Returns the visit, so the worker can go straight on to its tools.
 */
export async function assignInbox(client: { id: string; address: string | null }, staffId: string | null, consent: InboxConsent): Promise<string> {
  const items = await readInbox();
  const visitId = await visitFor(client.id, client.address, staffId);
  const at = nowIso();
  const blur = consent.blurFaces ? 1 : 0;
  const has = (k: InboxKind) => items.some((i) => i.kind === k);
  const photoConsent = consent.photos && has('PHOTO') ? await saveRow('consents', { visit_id: visitId, type: 'PHOTO', agreed: 1, agreed_at: at, blur_faces: blur }) : null;
  const videoConsent = consent.videos && has('VIDEO') ? await saveRow('consents', { visit_id: visitId, type: 'VIDEO', agreed: 1, agreed_at: at, blur_faces: blur }) : null;
  if (consent.recording && has('AUDIO')) await saveRow('consents', { visit_id: visitId, type: 'RECORDING', agreed: 1, agreed_at: at });

  for (const item of items) {
    if (item.kind === 'AUDIO') {
      await saveRow('recordings', { id: item.id, visit_id: visitId, duration_s: item.durationS ?? 0 });
      await setRecordingLocal(item.id, item.uri);
      continue;
    }
    const mediaId = await saveRow('media', {
      client_id: client.id,
      visit_id: visitId,
      kind: item.kind,
      caption: item.caption,
      mime_type: item.mime,
      size_bytes: item.size,
      blur_faces: item.kind === 'DOCUMENT' ? 0 : blur,
      consent_id: item.kind === 'PHOTO' ? photoConsent : item.kind === 'VIDEO' ? videoConsent : null,
      blur_regions: item.blurRegions?.length ? JSON.stringify(item.blurRegions) : null,
    });
    const dest = new File(dir('media'), `${mediaId}${item.uri.match(/\.[a-z0-9]{2,4}$/i)?.[0] ?? ''}`);
    await new File(item.uri).move(dest);
    await setMediaLocal(mediaId, dest.uri);
  }
  await writeInbox([]);
  return visitId;
}
