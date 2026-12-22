import { File } from 'expo-file-system';
import { addNetworkStateListener, getNetworkStateAsync } from 'expo-network';
import { api, ApiError, apiConfigured } from '@/api/client';
import { getDb } from '@/db/database';
import { emitDataChanged } from '@/db/events';
import { failedCount, pendingCount } from '@/db/repo';
import { SERVER_COLUMNS, SYNC_COLUMNS, TABLE_ORDER, type SyncTable } from '@/db/schema';

export interface SyncStatus {
  online: boolean;
  syncing: boolean;
  pending: number;
  failed: number;
  lastSyncedAt: string | null;
  error: string | null;
  enabled: boolean;
}

let status: SyncStatus = {
  online: false,
  syncing: false,
  pending: 0,
  failed: 0,
  lastSyncedAt: null,
  error: null,
  enabled: false,
};
const listeners = new Set<(s: SyncStatus) => void>();

function setStatus(patch: Partial<SyncStatus>): void {
  status = { ...status, ...patch };
  listeners.forEach((l) => l(status));
}
export function getSyncStatus(): SyncStatus {
  return status;
}
export function subscribeSync(listener: (s: SyncStatus) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function refreshCounts(): Promise<void> {
  setStatus({ pending: await pendingCount(), failed: await failedCount() });
}

interface OutboxEntry {
  seq: number;
  table_name: SyncTable;
  record_id: string;
  op: 'upsert' | 'delete';
}
interface PushResult {
  applied: string[];
  skipped: string[];
  rejected: { id: string; reason: string }[];
  assigned: Record<string, string>;
}
interface PullResult {
  serverTime: string;
  hasMore: boolean;
  changes: Partial<Record<SyncTable, Record<string, unknown>[]>>;
  staff: Record<string, unknown>[];
}

async function push(): Promise<void> {
  const db = await getDb();
  for (let round = 0; round < 20; round += 1) {
    const entries = await db.getAllAsync<OutboxEntry>(
      `SELECT seq, table_name, record_id, op FROM outbox WHERE last_error IS NULL ORDER BY seq LIMIT 200`,
    );
    if (!entries.length) return;

    // One change per record (latest op wins), parents before children.
    const latest = new Map<string, OutboxEntry>();
    for (const e of entries) latest.set(`${e.table_name}:${e.record_id}`, e);
    const ordered = [...latest.values()].sort(
      (a, b) => TABLE_ORDER.indexOf(a.table_name) - TABLE_ORDER.indexOf(b.table_name) || a.seq - b.seq,
    );
    const maxSeq = entries[entries.length - 1].seq;

    const changes = [];
    for (const e of ordered) {
      const cols = SYNC_COLUMNS[e.table_name];
      const row = await db.getFirstAsync<Record<string, unknown>>(
        `SELECT ${cols.join(', ')} FROM ${e.table_name} WHERE id = ?`,
        e.record_id,
      );
      if (row) changes.push({ table: e.table_name, op: e.op, row });
    }

    const result = await api<PushResult>('/sync/push', { method: 'POST', body: JSON.stringify({ changes }) });
    const rejected = new Map(result.rejected.map((r) => [r.id, r.reason]));
    await db.withTransactionAsync(async () => {
      for (const e of ordered) {
        const reason = rejected.get(e.record_id);
        if (reason) {
          await db.runAsync(
            `UPDATE outbox SET last_error = ?, attempts = attempts + 1 WHERE record_id = ? AND seq <= ?`,
            reason,
            e.record_id,
            maxSeq,
          );
          continue;
        }
        await db.runAsync(`DELETE FROM outbox WHERE record_id = ? AND seq <= ?`, e.record_id, maxSeq);
        const left = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM outbox WHERE record_id = ?`, e.record_id);
        if (!left?.n) await db.runAsync(`UPDATE ${e.table_name} SET synced = 1 WHERE id = ?`, e.record_id);
      }
      for (const [id, clientNo] of Object.entries(result.assigned)) {
        await db.runAsync(`UPDATE clients SET client_no = ? WHERE id = ?`, clientNo, id);
      }
    });
    emitDataChanged();
  }
}

/** Files that could not upload this round. One bad file no longer stops the rest of the sync. */
let uploadProblems: string[] = [];

function fileExists(uri: string): boolean {
  try {
    return new File(uri).exists;
  } catch {
    return true; // can't tell (e.g. a content:// address): let the upload try
  }
}

async function uploadRecordings(): Promise<void> {
  const db = await getDb();
  const pending = await db.getAllAsync<{ id: string; local_uri: string }>(
    `SELECT id, local_uri FROM recordings WHERE local_uri IS NOT NULL AND uploaded = 0 AND synced = 1 AND deleted_at IS NULL`,
  );
  for (const rec of pending) {
    if (!fileExists(rec.local_uri)) {
      // The file is gone from the phone (cleared or never finished saving): stop counting it as waiting.
      await db.runAsync(`UPDATE recordings SET local_uri = NULL WHERE id = ?`, rec.id);
      uploadProblems.push('a recording whose file is no longer on this phone');
      continue;
    }
    const name = rec.local_uri.split('/').pop() ?? `${rec.id}.m4a`;
    const form = new FormData();
    // React Native's FormData accepts a { uri, name, type } file descriptor.
    form.append('file', { uri: rec.local_uri, name, type: name.endsWith('.wav') ? 'audio/wav' : 'audio/mp4' } as unknown as Blob);
    try {
      const res = await api<{ file_path: string }>(`/uploads/recording/${rec.id}`, { method: 'POST', body: form }, 120000);
      await db.runAsync(`UPDATE recordings SET uploaded = 1, file_path = ? WHERE id = ?`, res.file_path, rec.id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) throw err;
      uploadProblems.push(`a recording (${err instanceof Error ? err.message : 'upload failed'})`);
    }
  }
  if (pending.length) emitDataChanged();
}

const MEDIA_FALLBACK_TYPE: Record<string, string> = { PHOTO: 'image/jpeg', VIDEO: 'video/mp4', DOCUMENT: 'application/pdf' };

/** Photos, videos and documents upload after their row has synced, same as recordings. */
async function uploadMedia(): Promise<void> {
  const db = await getDb();
  const pending = await db.getAllAsync<{ id: string; local_uri: string; kind: string; mime_type: string | null }>(
    `SELECT id, local_uri, kind, mime_type FROM media WHERE local_uri IS NOT NULL AND uploaded = 0 AND synced = 1 AND deleted_at IS NULL`,
  );
  for (const m of pending) {
    const what = m.kind === 'VIDEO' ? 'a video' : m.kind === 'DOCUMENT' ? 'a document' : 'a photo';
    if (!fileExists(m.local_uri)) {
      await db.runAsync(`UPDATE media SET local_uri = NULL WHERE id = ?`, m.id);
      uploadProblems.push(`${what} whose file is no longer on this phone`);
      continue;
    }
    const name = m.local_uri.split('/').pop() ?? m.id;
    const form = new FormData();
    form.append('file', { uri: m.local_uri, name, type: m.mime_type ?? MEDIA_FALLBACK_TYPE[m.kind] } as unknown as Blob);
    try {
      // Videos can be large on a weak rural signal: allow up to 10 minutes.
      const res = await api<{ file_path: string }>(`/uploads/media/${m.id}`, { method: 'POST', body: form }, 600000);
      await db.runAsync(`UPDATE media SET uploaded = 1, file_path = ? WHERE id = ?`, res.file_path, m.id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) throw err;
      uploadProblems.push(`${what} (${err instanceof Error ? err.message : 'upload failed'})`);
    }
  }
  if (pending.length) emitDataChanged();
}

async function pull(): Promise<void> {
  const db = await getDb();
  for (let round = 0; round < 20; round += 1) {
    const meta = await db.getFirstAsync<{ value: string }>(`SELECT value FROM meta WHERE key = 'lastPulledAt'`);
    const since = meta?.value ? `?since=${encodeURIComponent(meta.value)}` : '';
    const result = await api<PullResult>(`/sync/pull${since}`);

    await db.withTransactionAsync(async () => {
      for (const s of result.staff) {
        await db.runAsync(
          // email and active only come to an admin's phone; a caseworker's copy keeps them empty.
          `INSERT INTO staff (id, name, role, area, branch, phone, staff_no, email, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET name = excluded.name, role = excluded.role, area = excluded.area,
             branch = excluded.branch, phone = excluded.phone, staff_no = excluded.staff_no, email = excluded.email,
             active = excluded.active`,
          [
            ...[s.id, s.name, s.role, s.area, s.branch, s.phone, s.staff_no, s.email].map((v) => (v ?? null) as string | null),
            s.active === undefined ? 1 : Number(s.active),
          ],
        );
      }
      for (const table of TABLE_ORDER) {
        const cols = [...SYNC_COLUMNS[table], ...(SERVER_COLUMNS[table] ?? [])];
        for (const row of result.changes[table] ?? []) {
          // Never overwrite a local edit that has not been pushed yet.
          const local = await db.getFirstAsync<{ updated_at: string; synced: number }>(
            `SELECT updated_at, synced FROM ${table} WHERE id = ?`,
            row.id as string,
          );
          if (local && !local.synced && local.updated_at > String(row.updated_at)) continue;
          const values = cols.map((c) => {
            const v = row[c];
            if (v === undefined || v === null) return null;
            return typeof v === 'object' ? JSON.stringify(v) : (v as string | number);
          });
          const updates = [...cols.filter((c) => c !== 'id'), 'synced'].map((c) => `${c} = excluded.${c}`).join(', ');
          await db.runAsync(
            `INSERT INTO ${table} (${cols.join(', ')}, synced) VALUES (${cols.map(() => '?').join(', ')}, 1)
             ON CONFLICT(id) DO UPDATE SET ${updates}`,
            values,
          );
        }
      }
      await db.runAsync(
        `INSERT INTO meta (key, value) VALUES ('lastPulledAt', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        result.serverTime,
      );
    });
    emitDataChanged();
    if (!result.hasMore) return;
  }
}

let running: Promise<void> | null = null;
let backoffMs = 0;
let onAuthExpired: (() => void) | null = null;

/** Push, upload files, then pull. Never runs twice at once. */
export function syncNow(): Promise<void> {
  if (!status.enabled || !apiConfigured()) return Promise.resolve();
  if (running) return running;
  running = (async () => {
    setStatus({ syncing: true, error: null });
    try {
      uploadProblems = [];
      await push();
      await uploadRecordings();
      await uploadMedia();
      await pull();
      backoffMs = 0;
      setStatus({ lastSyncedAt: new Date().toISOString(), online: true, error: uploadProblems.length ? `Synced, but couldn't upload ${uploadProblems.join('; ')}` : null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed';
      if (err instanceof ApiError && err.status === 401) onAuthExpired?.();
      backoffMs = Math.min(backoffMs ? backoffMs * 2 : 15000, 5 * 60000);
      setStatus({ error: message });
    } finally {
      await refreshCounts();
      setStatus({ syncing: false });
      running = null;
    }
  })();
  return running;
}

let timer: ReturnType<typeof setInterval> | null = null;
let netSub: { remove: () => void } | null = null;
let debounce: ReturnType<typeof setTimeout> | null = null;

/** Start background sync for a signed-in user (not in offline demo mode). */
export async function startSync(opts: { onAuthExpired: () => void }): Promise<void> {
  onAuthExpired = opts.onAuthExpired;
  setStatus({ enabled: true });
  const net = await getNetworkStateAsync();
  setStatus({ online: Boolean(net.isInternetReachable ?? net.isConnected) });
  netSub?.remove();
  netSub = addNetworkStateListener((state) => {
    const online = Boolean(state.isInternetReachable ?? state.isConnected);
    const cameOnline = online && !status.online;
    setStatus({ online });
    if (cameOnline) void syncNow();
  });
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    if (status.online) void syncNow();
  }, 2 * 60000 + backoffMs);
  await refreshCounts();
  void syncNow();
}

export function stopSync(): void {
  if (timer) clearInterval(timer);
  netSub?.remove();
  timer = null;
  netSub = null;
  setStatus({ enabled: false, syncing: false });
}

/** Called after local saves: refresh the banner count and sync soon if online. */
export function notifyLocalChange(): void {
  void refreshCounts();
  if (!status.enabled || !status.online) return;
  if (debounce) clearTimeout(debounce);
  debounce = setTimeout(() => void syncNow(), 3000);
}

/** Let the user retry rejected changes (for example after fixing a duplicate IC). */
export async function retryFailed(): Promise<void> {
  const db = await getDb();
  await db.runAsync(`UPDATE outbox SET last_error = NULL`);
  await refreshCounts();
  void syncNow();
}

export async function listFailed(): Promise<{ table_name: string; record_id: string; last_error: string }[]> {
  const db = await getDb();
  return db.getAllAsync(`SELECT DISTINCT table_name, record_id, last_error FROM outbox WHERE last_error IS NOT NULL`);
}
