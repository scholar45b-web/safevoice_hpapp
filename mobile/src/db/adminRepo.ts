import { getDb } from './database';
import { emitDataChanged } from './events';
import { saveRow } from './repo';
import type {
  Client,
  Donation,
  EventType,
  EventWithHelp,
  FamilyMember,
  HelpStatus,
  Media,
  ReportReview,
  ReportWithClient,
  Staff,
  Volunteer,
  VolunteerForEvent,
} from './types';
import { icDigits } from '@/features/admin/format';
import { nowIso } from '@/lib/ids';

/** Queries for the admin screens. Writes still go through saveRow, so they sync like everything else. */

const reportSelect = `SELECT r.*, c.full_name AS client_name, c.client_no, s.name AS staff_name
  FROM reports r JOIN clients c ON c.id = r.client_id LEFT JOIN staff s ON s.id = r.staff_id`;

/** Reports waiting for the admin: sent or opened, not yet approved or rejected. Oldest last, like a stack. */
export async function reviewQueue(): Promise<ReportWithClient[]> {
  return (await getDb()).getAllAsync<ReportWithClient>(
    `${reportSelect} WHERE r.status IN ('SENT', 'READ') AND r.deleted_at IS NULL
     ORDER BY COALESCE(r.sent_at, r.updated_at) DESC LIMIT 100`,
  );
}

export async function listReviews(reportId: string): Promise<(ReportReview & { admin_name: string | null })[]> {
  return (await getDb()).getAllAsync<ReportReview & { admin_name: string | null }>(
    `SELECT rr.*, s.name AS admin_name FROM report_reviews rr LEFT JOIN staff s ON s.id = rr.admin_id
     WHERE rr.report_id = ? AND rr.deleted_at IS NULL ORDER BY rr.created_at DESC`,
    reportId,
  );
}

// ---------- Donations ----------
export async function donationsOn(day: string): Promise<(Donation & { display_name: string; photos: number })[]> {
  return (await getDb()).getAllAsync<Donation & { display_name: string; photos: number }>(
    `SELECT d.*, COALESCE(o.name, d.donor_name, 'Unknown donor') AS display_name,
       (SELECT COUNT(*) FROM media m WHERE m.donation_id = d.id AND m.deleted_at IS NULL) AS photos
     FROM donations d LEFT JOIN donors o ON o.id = d.donor_id
     WHERE d.received_on = ? AND d.deleted_at IS NULL ORDER BY d.created_at DESC`,
    day,
  );
}
export interface DayTotal {
  total: number;
  gifts: number;
  goods: number;
}
export async function donationTotal(day: string): Promise<DayTotal> {
  const row = await (await getDb()).getFirstAsync<{ total: number | null; gifts: number; goods: number | null }>(
    `SELECT SUM(CASE WHEN type = 'MONEY' THEN amount ELSE 0 END) AS total, COUNT(*) AS gifts,
            SUM(CASE WHEN type = 'GOODS' THEN 1 ELSE 0 END) AS goods
     FROM donations WHERE received_on = ? AND deleted_at IS NULL`,
    day,
  );
  return { total: row?.total ?? 0, gifts: row?.gifts ?? 0, goods: row?.goods ?? 0 };
}

// ---------- History check ----------
export interface HistoryMatch {
  kind: 'SAME_IC' | 'SIMILAR_NAME' | 'FAMILY';
  client: Client;
  /** For a family match: the person's own name and relationship. */
  person?: Pick<FamilyMember, 'name' | 'relationship' | 'ic_no'>;
  visits: number;
}


/**
 * Everyone who might be the same person: clients and family members with the same IC, then clients with a
 * similar name (every word of the name appears). Searches the whole database on this phone; an admin's phone
 * holds every client.
 */
export async function historyMatches(query: string, excludeClientId?: string): Promise<HistoryMatch[]> {
  const db = await getDb();
  const ic = icDigits(query);
  const out: HistoryMatch[] = [];
  const seen = new Set<string>(excludeClientId ? [excludeClientId] : []);
  const visitsOf = async (clientId: string) =>
    (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM visits WHERE client_id = ? AND deleted_at IS NULL`, clientId))?.n ?? 0;
  const digitsSql = (col: string) => `REPLACE(REPLACE(REPLACE(${col}, '-', ''), ' ', ''), '.', '')`;

  if (ic.length >= 6) {
    const clients = await db.getAllAsync<Client>(
      `SELECT * FROM clients WHERE ${digitsSql('ic_no')} = ? AND deleted_at IS NULL LIMIT 20`,
      ic,
    );
    for (const c of clients) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      out.push({ kind: 'SAME_IC', client: c, visits: await visitsOf(c.id) });
    }
    const family = await db.getAllAsync<FamilyMember & { c_id: string }>(
      `SELECT f.*, f.client_id AS c_id FROM family_members f WHERE ${digitsSql('f.ic_no')} = ? AND f.deleted_at IS NULL LIMIT 20`,
      ic,
    );
    for (const f of family) {
      const c = await db.getFirstAsync<Client>(`SELECT * FROM clients WHERE id = ?`, f.c_id);
      if (c && c.id !== excludeClientId) {
        out.push({ kind: 'FAMILY', client: c, person: { name: f.name, relationship: f.relationship, ic_no: f.ic_no }, visits: await visitsOf(c.id) });
      }
    }
  }

  const words = query
    .replace(/[0-9-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !['bin', 'binti', 'bt', 'b', 'a/l', 'a/p'].includes(w.toLowerCase()));
  if (words.length) {
    const clients = await db.getAllAsync<Client>(
      `SELECT * FROM clients WHERE deleted_at IS NULL AND ${words.map(() => 'full_name LIKE ?').join(' AND ')}
       ORDER BY full_name COLLATE NOCASE LIMIT 20`,
      words.map((w) => `%${w}%`),
    );
    for (const c of clients) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      out.push({ kind: 'SIMILAR_NAME', client: c, visits: await visitsOf(c.id) });
    }
    const family = await db.getAllAsync<FamilyMember>(
      `SELECT * FROM family_members WHERE deleted_at IS NULL AND ${words.map(() => 'name LIKE ?').join(' AND ')} LIMIT 20`,
      words.map((w) => `%${w}%`),
    );
    for (const f of family) {
      const c = await db.getFirstAsync<Client>(`SELECT * FROM clients WHERE id = ?`, f.client_id);
      if (c && c.id !== excludeClientId && !out.some((m) => m.kind === 'FAMILY' && m.person?.name === f.name)) {
        out.push({ kind: 'FAMILY', client: c, person: { name: f.name, relationship: f.relationship, ic_no: f.ic_no }, visits: await visitsOf(c.id) });
      }
    }
  }
  return out;
}

/** Earlier records that may be the same person as this report's client (same IC, or the same name). */
export async function possibleEarlierRecords(clientId: string): Promise<HistoryMatch[]> {
  const c = await (await getDb()).getFirstAsync<Client>(`SELECT * FROM clients WHERE id = ?`, clientId);
  if (!c) return [];
  const byIc = c.ic_no ? await historyMatches(c.ic_no, c.id) : [];
  const byName = (await historyMatches(c.full_name, c.id)).filter((m) => !byIc.some((b) => b.client.id === m.client.id));
  return [...byIc, ...byName];
}

// ---------- Admin calendar ----------
const eventSelect = `SELECT e.*, c.full_name AS client_name,
    (SELECT COUNT(*) FROM event_volunteers ev WHERE ev.event_id = e.id AND ev.status = 'CONFIRMED' AND ev.deleted_at IS NULL) AS confirmed,
    (SELECT v.name FROM event_volunteers ev JOIN volunteers v ON v.id = ev.volunteer_id
       WHERE ev.event_id = e.id AND ev.status = 'CONFIRMED' AND ev.deleted_at IS NULL ORDER BY ev.updated_at LIMIT 1) AS helper_name
  FROM events e LEFT JOIN clients c ON c.id = e.client_id`;

export async function eventsOn(day: string, type: EventType): Promise<EventWithHelp[]> {
  return (await getDb()).getAllAsync<EventWithHelp>(
    `${eventSelect} WHERE e.event_date = ? AND e.type = ? AND e.deleted_at IS NULL AND e.status <> 'CANCELLED'
     ORDER BY COALESCE(e.start_time, '99:99')`,
    day,
    type,
  );
}
export async function getEvent(id: string): Promise<EventWithHelp | null> {
  return (await getDb()).getFirstAsync<EventWithHelp>(`${eventSelect} WHERE e.id = ?`, id);
}
/** How many events of this type each day has, for the day strip dots. */
export async function eventCounts(from: string, to: string, type: EventType): Promise<Record<string, number>> {
  const rows = await (await getDb()).getAllAsync<{ event_date: string; n: number }>(
    `SELECT event_date, COUNT(*) AS n FROM events WHERE event_date BETWEEN ? AND ? AND type = ?
       AND deleted_at IS NULL AND status <> 'CANCELLED' GROUP BY event_date`,
    from,
    to,
    type,
  );
  return Object.fromEntries(rows.map((r) => [r.event_date, r.n]));
}

export { needsHelp } from '@/features/admin/format';

// ---------- Volunteers ----------
/** Every active volunteer; with an event, also whether each was asked, said yes or said no. Nearest area first. */
export async function volunteersFor(eventId: string | null, area?: string | null): Promise<VolunteerForEvent[]> {
  return (await getDb()).getAllAsync<VolunteerForEvent>(
    `SELECT v.*, ev.id AS help_id, ev.status AS help_status, ev.called_at
     FROM volunteers v LEFT JOIN event_volunteers ev ON ev.volunteer_id = v.id AND ev.event_id = ? AND ev.deleted_at IS NULL
     WHERE v.deleted_at IS NULL AND v.active = 1
     ORDER BY CASE WHEN ev.status = 'CONFIRMED' THEN 0 WHEN ? IS NOT NULL AND v.area = ? THEN 1 ELSE 2 END,
              v.has_vehicle DESC, v.name COLLATE NOCASE`,
    eventId ?? '',
    area ?? null,
    area ?? null,
  );
}

/** One row per event and volunteer: reuses the existing row so the pair stays unique on the server. */
export async function setHelp(eventId: string, volunteer: Pick<VolunteerForEvent, 'id' | 'help_id'>, status: HelpStatus): Promise<void> {
  await saveRow('event_volunteers', {
    ...(volunteer.help_id ? { id: volunteer.help_id } : {}),
    event_id: eventId,
    volunteer_id: volunteer.id,
    status,
    called_at: nowIso(),
  });
}

export async function getVolunteer(id: string): Promise<Volunteer | null> {
  return (await getDb()).getFirstAsync<Volunteer>(`SELECT * FROM volunteers WHERE id = ?`, id);
}

/** Deliveries and events this volunteer said yes to, newest first. */
export async function helpedWith(volunteerId: string): Promise<{ id: string; title: string; event_date: string; type: string }[]> {
  return (await getDb()).getAllAsync(
    `SELECT e.id, e.title, e.event_date, e.type FROM event_volunteers ev JOIN events e ON e.id = ev.event_id
     WHERE ev.volunteer_id = ? AND ev.status = 'CONFIRMED' AND ev.deleted_at IS NULL AND e.deleted_at IS NULL
     ORDER BY e.event_date DESC LIMIT 20`,
    volunteerId,
  );
}

// ---------- Staff ----------
export async function listCaseworkers(): Promise<(Staff & { week_visits: number })[]> {
  const today = new Date();
  const weekAgo = new Date(today.getTime() - 6 * 86400000).toISOString().slice(0, 10);
  const weekAhead = new Date(today.getTime() + 6 * 86400000).toISOString().slice(0, 10);
  return (await getDb()).getAllAsync<Staff & { week_visits: number }>(
    `SELECT s.*, (SELECT COUNT(*) FROM visits v WHERE v.staff_id = s.id AND v.deleted_at IS NULL AND v.status <> 'CANCELLED'
        AND v.visit_date BETWEEN ? AND ?) AS week_visits
     FROM staff s ORDER BY CASE WHEN s.role = 'ADMIN' THEN 1 ELSE 0 END, s.name COLLATE NOCASE`,
    weekAgo,
    weekAhead,
  );
}

/** After the server accepts a change to an account, copy it into this phone's staff list (staff rows don't use the outbox). */
export async function updateLocalStaff(s: Partial<Staff> & { id: string }): Promise<void> {
  const db = await getDb();
  const cols = (['name', 'role', 'area', 'branch', 'phone', 'staff_no', 'email', 'active'] as const).filter((c) => s[c] !== undefined);
  const exists = await db.getFirstAsync<{ id: string }>(`SELECT id FROM staff WHERE id = ?`, s.id);
  const value = (c: (typeof cols)[number]) => (c === 'active' ? (s.active ? 1 : 0) : ((s[c] as string | null | undefined) ?? null));
  if (exists) {
    if (cols.length) await db.runAsync(`UPDATE staff SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`, [...cols.map(value), s.id]);
  } else {
    await db.runAsync(`INSERT INTO staff (id, ${cols.join(', ')}) VALUES (?, ${cols.map(() => '?').join(', ')})`, [s.id, ...cols.map(value)]);
  }
  emitDataChanged();
}

// ---------- Admin photos (donations and drives) ----------
export async function photosFor(owner: { eventId?: string; donationId?: string }): Promise<Media[]> {
  const col = owner.eventId ? 'event_id' : 'donation_id';
  return (await getDb()).getAllAsync<Media>(
    `SELECT * FROM media WHERE ${col} = ? AND deleted_at IS NULL ORDER BY created_at`,
    owner.eventId ?? owner.donationId ?? '',
  );
}

// ---------- What a visit left behind (for the report review) ----------
export async function visitRecordings(visitId: string): Promise<{ id: string; duration_s: number; created_at: string; summary: string | null; transcript: string | null; has_audio: number }[]> {
  return (await getDb()).getAllAsync(
    `SELECT id, duration_s, created_at, summary, transcript,
       CASE WHEN local_uri IS NOT NULL OR file_path IS NOT NULL THEN 1 ELSE 0 END AS has_audio
     FROM recordings WHERE visit_id = ? AND deleted_at IS NULL ORDER BY created_at`,
    visitId,
  );
}
export async function visitMedia(visitId: string): Promise<Media[]> {
  return (await getDb()).getAllAsync<Media>(`SELECT * FROM media WHERE visit_id = ? AND deleted_at IS NULL ORDER BY created_at`, visitId);
}
