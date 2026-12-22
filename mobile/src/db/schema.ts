/**
 * Local SQLite schema. Column names match the MySQL server so rows sync as-is.
 * Extra local-only columns: synced (0/1), and for recordings and media local_uri + uploaded.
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
  // v2: Hope Place interview fixes. Case outcomes + archive, community project, family link, map pin,
  // visit form sections, mood check, face-blur consent, and photo/video/document capture.
  `
  ALTER TABLE clients ADD COLUMN archived_at TEXT;
  ALTER TABLE clients ADD COLUMN community_project TEXT;
  ALTER TABLE clients ADD COLUMN linked_client_id TEXT;
  ALTER TABLE clients ADD COLUMN linked_relationship TEXT;
  ALTER TABLE clients ADD COLUMN latitude REAL;
  ALTER TABLE clients ADD COLUMN longitude REAL;
  CREATE INDEX IF NOT EXISTS ix_clients_area ON clients(area);
  CREATE INDEX IF NOT EXISTS ix_clients_linked ON clients(linked_client_id);
  ALTER TABLE visit_notes ADD COLUMN family_background TEXT;
  ALTER TABLE visit_notes ADD COLUMN household_income REAL;
  ALTER TABLE visit_notes ADD COLUMN income_sources TEXT;
  ALTER TABLE visit_notes ADD COLUMN monthly_expenses REAL;
  ALTER TABLE visit_notes ADD COLUMN observations TEXT;
  ALTER TABLE visit_notes ADD COLUMN sop_criteria TEXT;
  ALTER TABLE visit_notes ADD COLUMN mood_check TEXT;
  ALTER TABLE consents ADD COLUMN blur_faces INTEGER NOT NULL DEFAULT 0;
  CREATE TABLE IF NOT EXISTS media (
    id TEXT PRIMARY KEY NOT NULL, client_id TEXT NOT NULL, visit_id TEXT, kind TEXT NOT NULL, caption TEXT,
    mime_type TEXT, size_bytes INTEGER, blur_faces INTEGER NOT NULL DEFAULT 0, consent_id TEXT, file_path TEXT,
    local_uri TEXT, uploaded INTEGER NOT NULL DEFAULT 0, ${common}
  );
  CREATE INDEX IF NOT EXISTS ix_media_client ON media(client_id);
  CREATE INDEX IF NOT EXISTS ix_media_visit ON media(visit_id);
  `,
  // v3: field choices after the preview. Address details, hand-marked face blur, full consent form,
  // timed transcript and overview lines (same columns as server/migrations/003_field_choices.sql).
  `
  ALTER TABLE clients ADD COLUMN address_building TEXT;
  ALTER TABLE clients ADD COLUMN address_unit TEXT;
  ALTER TABLE clients ADD COLUMN address_note TEXT;
  ALTER TABLE clients ADD COLUMN address_label TEXT;
  ALTER TABLE media ADD COLUMN blur_regions TEXT;
  ALTER TABLE media ADD COLUMN blurred_at TEXT;
  ALTER TABLE consents ADD COLUMN form_version TEXT;
  ALTER TABLE recordings ADD COLUMN transcript_segments TEXT;
  ALTER TABLE recordings ADD COLUMN summary TEXT;
  `,
  // v4: visit reports drafted from the transcript, sent to the admin (mirrors server migration 004).
  `
  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY NOT NULL, visit_id TEXT NOT NULL, client_id TEXT NOT NULL, staff_id TEXT, recording_id TEXT,
    report_date TEXT NOT NULL, worker_agency TEXT, purpose_sources TEXT, background TEXT, wishes_feelings TEXT,
    facts_observations TEXT, analysis TEXT, next_steps TEXT, review_date TEXT, status TEXT NOT NULL DEFAULT 'DRAFT',
    sent_at TEXT, read_at TEXT, read_by TEXT, ${common}
  );
  CREATE INDEX IF NOT EXISTS ix_reports_visit ON reports(visit_id);
  CREATE INDEX IF NOT EXISTS ix_reports_status ON reports(status);
  `,
  // v5: admin side (mirrors server migration 005): report review, donations, volunteers and the admin calendar.
  // Pull everything again once, so the new tables fill from the server (unsent local edits are never overwritten).
  `
  ALTER TABLE staff ADD COLUMN email TEXT;
  ALTER TABLE staff ADD COLUMN active INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE reports ADD COLUMN reviewed_by TEXT;
  ALTER TABLE reports ADD COLUMN reviewed_at TEXT;
  ALTER TABLE reports ADD COLUMN review_note TEXT;
  CREATE TABLE IF NOT EXISTS report_reviews (
    id TEXT PRIMARY KEY NOT NULL, report_id TEXT NOT NULL, admin_id TEXT NOT NULL, action TEXT NOT NULL, reason TEXT,
    changed_fields TEXT, ${common}
  );
  CREATE INDEX IF NOT EXISTS ix_rr_report ON report_reviews(report_id);
  CREATE TABLE IF NOT EXISTS donors (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'PERSON', phone TEXT, email TEXT, notes TEXT, ${common}
  );
  CREATE TABLE IF NOT EXISTS donations (
    id TEXT PRIMARY KEY NOT NULL, donor_id TEXT, donor_name TEXT, received_on TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'MONEY',
    amount REAL, method TEXT, reference_no TEXT, goods_description TEXT, purpose TEXT, notes TEXT, ${common}
  );
  CREATE INDEX IF NOT EXISTS ix_donations_day ON donations(received_on);
  CREATE TABLE IF NOT EXISTS volunteers (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, area TEXT, has_vehicle INTEGER NOT NULL DEFAULT 0,
    available_days TEXT, active INTEGER NOT NULL DEFAULT 1, notes TEXT, ${common}
  );
  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY NOT NULL, type TEXT NOT NULL, title TEXT NOT NULL, event_date TEXT NOT NULL, start_time TEXT, end_time TEXT,
    location TEXT, latitude REAL, longitude REAL, client_id TEXT, goods_description TEXT, volunteers_needed INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'PLANNED', notes TEXT, ${common}
  );
  CREATE INDEX IF NOT EXISTS ix_events_type_date ON events(type, event_date);
  CREATE TABLE IF NOT EXISTS event_staff (
    id TEXT PRIMARY KEY NOT NULL, event_id TEXT NOT NULL, staff_id TEXT NOT NULL, ${common}
  );
  CREATE TABLE IF NOT EXISTS event_volunteers (
    id TEXT PRIMARY KEY NOT NULL, event_id TEXT NOT NULL, volunteer_id TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'ASKED',
    called_at TEXT, ${common}
  );
  CREATE INDEX IF NOT EXISTS ix_ev_event ON event_volunteers(event_id);
  DELETE FROM meta WHERE key = 'lastPulledAt';
  `,
  // v6: admin photos (mirrors server migration 006). A photo may belong to a donation or an event instead of a client,
  // so client_id may be empty. SQLite can't drop a NOT NULL, so the table is rebuilt with every row copied across.
  `
  CREATE TABLE media_v6 (
    id TEXT PRIMARY KEY NOT NULL, client_id TEXT, visit_id TEXT, event_id TEXT, donation_id TEXT, kind TEXT NOT NULL,
    caption TEXT, mime_type TEXT, size_bytes INTEGER, blur_faces INTEGER NOT NULL DEFAULT 0, blur_regions TEXT,
    blurred_at TEXT, consent_id TEXT, file_path TEXT, local_uri TEXT, uploaded INTEGER NOT NULL DEFAULT 0, ${common}
  );
  INSERT INTO media_v6 (id, client_id, visit_id, kind, caption, mime_type, size_bytes, blur_faces, blur_regions, blurred_at,
    consent_id, file_path, local_uri, uploaded, created_at, updated_at, deleted_at, created_by, updated_by, synced)
  SELECT id, client_id, visit_id, kind, caption, mime_type, size_bytes, blur_faces, blur_regions, blurred_at,
    consent_id, file_path, local_uri, uploaded, created_at, updated_at, deleted_at, created_by, updated_by, synced FROM media;
  DROP TABLE media;
  ALTER TABLE media_v6 RENAME TO media;
  CREATE INDEX IF NOT EXISTS ix_media_client ON media(client_id);
  CREATE INDEX IF NOT EXISTS ix_media_visit ON media(visit_id);
  CREATE INDEX IF NOT EXISTS ix_media_event ON media(event_id);
  CREATE INDEX IF NOT EXISTS ix_media_donation ON media(donation_id);
  `,
  // Volunteer labels (JSON list), so the admin can find who can help with what.
  `ALTER TABLE volunteers ADD COLUMN labels TEXT;`,
];

/** Columns the phone may send for each synced table (mirrors server/src/sync/tables.ts). */
const base = ['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by'];
export const SYNC_COLUMNS = {
  clients: [
    ...base,
    'full_name', 'ic_no', 'phone', 'address', 'address_building', 'address_unit', 'address_note', 'address_label', 'area', 'latitude', 'longitude', 'tags', 'community_project',
    'linked_client_id', 'linked_relationship', 'case_status', 'archived_at', 'next_review_date', 'notes',
  ],
  family_members: [...base, 'client_id', 'name', 'ic_no', 'relationship'],
  visits: [...base, 'client_id', 'staff_id', 'visit_date', 'time_slot', 'address', 'type', 'status', 'phone_confirmed'],
  visit_notes: [
    ...base,
    'visit_id', 'adults', 'children', 'family_background', 'household_income', 'income_sources', 'monthly_expenses',
    'living_conditions', 'observations', 'safety_notes', 'sop_criteria', 'tool', 'mood', 'mood_check', 'answers',
  ],
  consents: [...base, 'visit_id', 'type', 'agreed', 'agreed_at', 'blur_faces', 'form_version'],
  recordings: [...base, 'visit_id', 'duration_s'],
  media: [...base, 'client_id', 'visit_id', 'event_id', 'donation_id', 'kind', 'caption', 'mime_type', 'size_bytes', 'blur_faces', 'blur_regions', 'consent_id'],
  reports: [
    ...base,
    'visit_id', 'client_id', 'staff_id', 'recording_id', 'report_date', 'worker_agency', 'purpose_sources', 'background',
    'wishes_feelings', 'facts_observations', 'analysis', 'next_steps', 'review_date', 'status', 'sent_at', 'read_at', 'read_by',
    'reviewed_by', 'reviewed_at', 'review_note',
  ],
  // Admin side: only an admin's phone writes these (the server refuses them from a caseworker).
  report_reviews: [...base, 'report_id', 'admin_id', 'action', 'reason', 'changed_fields'],
  donors: [...base, 'name', 'kind', 'phone', 'email', 'notes'],
  donations: [...base, 'donor_id', 'donor_name', 'received_on', 'type', 'amount', 'method', 'reference_no', 'goods_description', 'purpose', 'notes'],
  volunteers: [...base, 'name', 'phone', 'area', 'has_vehicle', 'available_days', 'active', 'notes', 'labels'],
  events: [
    ...base,
    'type', 'title', 'event_date', 'start_time', 'end_time', 'location', 'latitude', 'longitude', 'client_id',
    'goods_description', 'volunteers_needed', 'status', 'notes',
  ],
  event_staff: [...base, 'event_id', 'staff_id'],
  event_volunteers: [...base, 'event_id', 'volunteer_id', 'status', 'called_at'],
} as const;

/** Columns that only arrive from the server on pull. */
export const SERVER_COLUMNS: Partial<Record<SyncTable, string[]>> = {
  clients: ['client_no'],
  recordings: ['file_path', 'transcript', 'transcript_segments', 'summary'],
  media: ['file_path', 'blurred_at'],
};

export type SyncTable = keyof typeof SYNC_COLUMNS;
export const TABLE_ORDER: SyncTable[] = [
  'clients', 'family_members', 'visits', 'visit_notes', 'consents', 'recordings', 'media', 'reports', 'report_reviews',
  'donors', 'donations', 'volunteers', 'events', 'event_staff', 'event_volunteers',
];
