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
    writable: [
      ...common,
      'full_name', 'ic_no', 'phone', 'address', 'address_building', 'address_unit', 'address_note', 'address_label', 'area', 'latitude', 'longitude', 'tags', 'community_project',
      'linked_client_id', 'linked_relationship', 'case_status', 'archived_at', 'next_review_date', 'notes',
    ],
    serverOnly: ['client_no'],
    dateOnly: ['next_review_date'],
    dateTimes: [...commonDateTimes, 'archived_at'],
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
    writable: [
      ...common,
      'visit_id', 'adults', 'children', 'family_background', 'household_income', 'income_sources', 'monthly_expenses',
      'living_conditions', 'observations', 'safety_notes', 'sop_criteria', 'tool', 'mood', 'mood_check', 'answers',
    ],
    serverOnly: [],
    dateOnly: [],
    dateTimes: commonDateTimes,
    booleans: [],
  },
  consents: {
    name: 'consents',
    writable: [...common, 'visit_id', 'type', 'agreed', 'agreed_at', 'blur_faces', 'form_version'],
    serverOnly: [],
    dateOnly: [],
    dateTimes: [...commonDateTimes, 'agreed_at'],
    booleans: ['agreed', 'blur_faces'],
  },
  recordings: {
    name: 'recordings',
    writable: [...common, 'visit_id', 'duration_s'],
    serverOnly: ['file_path', 'transcript', 'transcript_segments', 'summary'],
    dateOnly: [],
    dateTimes: commonDateTimes,
    booleans: [],
  },
  media: {
    name: 'media',
    writable: [...common, 'client_id', 'visit_id', 'kind', 'caption', 'mime_type', 'size_bytes', 'blur_faces', 'blur_regions', 'consent_id'],
    serverOnly: ['file_path', 'blurred_at'],
    dateOnly: [],
    dateTimes: [...commonDateTimes, 'blurred_at'],
    booleans: ['blur_faces'],
  },
  reports: {
    name: 'reports',
    writable: [
      ...common,
      'visit_id', 'client_id', 'staff_id', 'recording_id', 'report_date', 'worker_agency', 'purpose_sources', 'background',
      'wishes_feelings', 'facts_observations', 'analysis', 'next_steps', 'review_date', 'status', 'sent_at', 'read_at', 'read_by',
    ],
    serverOnly: [],
    dateOnly: ['report_date', 'review_date'],
    dateTimes: [...commonDateTimes, 'sent_at', 'read_at'],
    booleans: [],
  },
};

/** Push order matters: parents before children so foreign references exist. */
export const TABLE_ORDER = ['clients', 'family_members', 'visits', 'visit_notes', 'consents', 'recordings', 'media', 'reports'] as const;
