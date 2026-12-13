/**
 * Which tables the phone may sync, and which columns it may write.
 * Column names are identical on the phone (SQLite) and the server (MySQL), so rows move as-is.
 */
export interface SyncTable {
  name: string;
  /** Columns the phone is allowed to write. */
  writable: string[];
  /** Columns only the server writes, sent back on pull. */
  serverOnly: string[];
  /** DATE columns (YYYY-MM-DD, not timestamps). */
  dateOnly: string[];
  /** DATETIME columns that arrive from the phone as ISO strings. */
  dateTimes: string[];
  /** Boolean columns stored as TINYINT. */
  booleans: string[];
}

const common = ['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by'];
const commonDateTimes = ['created_at', 'updated_at', 'deleted_at'];

export const SYNC_TABLES: Record<string, SyncTable> = {
  clients: {
    name: 'clients',
    writable: [...common, 'full_name', 'ic_no', 'phone', 'address', 'area', 'tags', 'case_status', 'next_review_date', 'notes'],
    serverOnly: ['client_no'],
    dateOnly: ['next_review_date'],
    dateTimes: commonDateTimes,
    booleans: [],
  },
  family_members: {
    name: 'family_members',
    writable: [...common, 'client_id', 'name', 'ic_no', 'relationship'],
    serverOnly: [],
    dateOnly: [],
    dateTimes: commonDateTimes,
    booleans: [],
  },
  visits: {
    name: 'visits',
    writable: [...common, 'client_id', 'staff_id', 'visit_date', 'time_slot', 'address', 'type', 'status', 'phone_confirmed'],
    serverOnly: [],
    dateOnly: ['visit_date'],
    dateTimes: commonDateTimes,
    booleans: ['phone_confirmed'],
  },
  visit_notes: {
    name: 'visit_notes',
    writable: [...common, 'visit_id', 'adults', 'children', 'living_conditions', 'safety_notes', 'tool', 'mood', 'answers'],
    serverOnly: [],
    dateOnly: [],
    dateTimes: commonDateTimes,
    booleans: [],
  },
  consents: {
    name: 'consents',
    writable: [...common, 'visit_id', 'type', 'agreed', 'agreed_at'],
    serverOnly: [],
    dateOnly: [],
    dateTimes: [...commonDateTimes, 'agreed_at'],
    booleans: ['agreed'],
  },
  recordings: {
    name: 'recordings',
    writable: [...common, 'visit_id', 'duration_s'],
    serverOnly: ['file_path', 'transcript'],
    dateOnly: [],
    dateTimes: commonDateTimes,
    booleans: [],
  },
};

/** Push order matters: parents before children so foreign references exist. */
export const TABLE_ORDER = ['clients', 'family_members', 'visits', 'visit_notes', 'consents', 'recordings'] as const;
