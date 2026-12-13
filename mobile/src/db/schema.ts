/**
 * Local SQLite schema. Column names match the MySQL server so rows sync as-is.
 * Extra local-only columns: synced (0/1), and for recordings local_uri + uploaded.
 */
const common = `
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  created_by TEXT,
  updated_by TEXT,
  synced INTEGER NOT NULL DEFAULT 0`;

export const MIGRATIONS: string[] = [
  // v1
  `
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS staff (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, role TEXT, area TEXT, branch TEXT, phone TEXT, staff_no TEXT
  );
  CREATE TABLE IF NOT EXISTS clients (
    id TEXT PRIMARY KEY NOT NULL, client_no TEXT, full_name TEXT NOT NULL, ic_no TEXT, phone TEXT, address TEXT,
    area TEXT, tags TEXT, case_status TEXT NOT NULL DEFAULT 'PENDING', next_review_date TEXT, notes TEXT, ${common}
  );
  CREATE INDEX IF NOT EXISTS ix_clients_name ON clients(full_name);
  CREATE INDEX IF NOT EXISTS ix_clients_ic ON clients(ic_no);
  CREATE TABLE IF NOT EXISTS family_members (
    id TEXT PRIMARY KEY NOT NULL, client_id TEXT NOT NULL, name TEXT NOT NULL, ic_no TEXT, relationship TEXT, ${common}
  );
  CREATE INDEX IF NOT EXISTS ix_family_client ON family_members(client_id);
  CREATE TABLE IF NOT EXISTS visits (
    id TEXT PRIMARY KEY NOT NULL, client_id TEXT NOT NULL, staff_id TEXT, visit_date TEXT NOT NULL, time_slot TEXT,
    address TEXT, type TEXT NOT NULL DEFAULT 'INITIAL', status TEXT NOT NULL DEFAULT 'PLANNED',
    phone_confirmed INTEGER NOT NULL DEFAULT 0, ${common}
  );
  CREATE INDEX IF NOT EXISTS ix_visits_date ON visits(visit_date);
  CREATE INDEX IF NOT EXISTS ix_visits_client ON visits(client_id);
  CREATE TABLE IF NOT EXISTS visit_notes (
    id TEXT PRIMARY KEY NOT NULL, visit_id TEXT NOT NULL, adults INTEGER, children INTEGER, living_conditions TEXT,
    safety_notes TEXT, tool TEXT, mood TEXT, answers TEXT, ${common}
  );
  CREATE INDEX IF NOT EXISTS ix_notes_visit ON visit_notes(visit_id);
  CREATE TABLE IF NOT EXISTS consents (
    id TEXT PRIMARY KEY NOT NULL, visit_id TEXT NOT NULL, type TEXT NOT NULL, agreed INTEGER NOT NULL, agreed_at TEXT, ${common}
  );
  CREATE TABLE IF NOT EXISTS recordings (
    id TEXT PRIMARY KEY NOT NULL, visit_id TEXT NOT NULL, duration_s INTEGER NOT NULL DEFAULT 0, file_path TEXT,
    transcript TEXT, local_uri TEXT, uploaded INTEGER NOT NULL DEFAULT 0, ${common}
  );
  CREATE INDEX IF NOT EXISTS ix_recordings_visit ON recordings(visit_id);
  CREATE TABLE IF NOT EXISTS outbox (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, table_name TEXT NOT NULL, record_id TEXT NOT NULL, op TEXT NOT NULL,
    created_at TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT
  );
  CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT);
  `,
];

/** Columns the phone may send for each synced table (mirrors server/src/sync/tables.ts). */
const base = ['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by'];
export const SYNC_COLUMNS = {
  clients: [...base, 'full_name', 'ic_no', 'phone', 'address', 'area', 'tags', 'case_status', 'next_review_date', 'notes'],
  family_members: [...base, 'client_id', 'name', 'ic_no', 'relationship'],
  visits: [...base, 'client_id', 'staff_id', 'visit_date', 'time_slot', 'address', 'type', 'status', 'phone_confirmed'],
  visit_notes: [...base, 'visit_id', 'adults', 'children', 'living_conditions', 'safety_notes', 'tool', 'mood', 'answers'],
  consents: [...base, 'visit_id', 'type', 'agreed', 'agreed_at'],
  recordings: [...base, 'visit_id', 'duration_s'],
} as const;

/** Columns that only arrive from the server on pull. */
export const SERVER_COLUMNS: Partial<Record<SyncTable, string[]>> = {
  clients: ['client_no'],
  recordings: ['file_path', 'transcript'],
};

export type SyncTable = keyof typeof SYNC_COLUMNS;
export const TABLE_ORDER: SyncTable[] = ['clients', 'family_members', 'visits', 'visit_notes', 'consents', 'recordings'];
