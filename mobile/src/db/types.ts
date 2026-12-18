export interface Staff {
  id: string;
  name: string;
  role: 'CASEWORKER' | 'ADMIN';
  area: string | null;
  branch: string | null;
  phone: string | null;
  staff_no: string | null;
  email?: string;
}

interface Synced {
  id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  created_by: string | null;
  updated_by: string | null;
  synced: number;
}

export type CaseStatus = 'PENDING' | 'ACTIVE' | 'REVIEW_DUE' | 'INACTIVE' | 'APPROVED' | 'REJECTED' | 'ONE_OFF' | 'CLOSED';
export interface Client extends Synced {
  client_no: string | null;
  full_name: string;
  ic_no: string | null;
  phone: string | null;
  address: string | null;
  address_building: string | null;
  address_unit: string | null;
  /** Directions, e.g. "blue gate after the surau". */
  address_note: string | null;
  address_label: string | null;
  area: string | null;
  latitude: number | null;
  longitude: number | null;
  tags: string | null; // JSON array
  /** Name of the community project the client belongs to, if any. */
  community_project: string | null;
  /** A past applicant whose family this client belongs to. */
  linked_client_id: string | null;
  linked_relationship: string | null;
  case_status: CaseStatus;
  /** Archived clients are hidden from lists but never deleted. */
  archived_at: string | null;
  next_review_date: string | null;
  notes: string | null;
}

export interface FamilyMember extends Synced {
  client_id: string;
  name: string;
  ic_no: string | null;
  relationship: string | null;
}

export type VisitStatus = 'PLANNED' | 'CONFIRMED' | 'DONE' | 'CANCELLED';
export type VisitType = 'INITIAL' | 'FOLLOW_UP' | 'REASSESSMENT';
export interface Visit extends Synced {
  client_id: string;
  staff_id: string | null;
  visit_date: string;
  time_slot: string | null;
  address: string | null;
  type: VisitType;
  status: VisitStatus;
  phone_confirmed: number;
}
export interface VisitWithClient extends Visit {
  client_name: string;
  client_no: string | null;
  client_area: string | null;
}

export type Tool = 'STANDARD' | 'CHILDREN' | 'ELDERLY' | 'SPECIAL';
export type Mood = 'SAD' | 'NEUTRAL' | 'HAPPY';
export interface VisitNote extends Synced {
  visit_id: string;
  adults: number | null;
  children: number | null;
  family_background: string | null;
  household_income: number | null;
  income_sources: string | null; // JSON array
  monthly_expenses: number | null;
  living_conditions: string | null;
  observations: string | null;
  safety_notes: string | null;
  sop_criteria: string | null; // JSON object
  tool: Tool | null;
  mood: Mood | null;
  /** Emoji mood check asked before the Standard Interview. */
  mood_check: Mood | null;
  answers: string | null; // JSON object
}

export interface Consent extends Synced {
  visit_id: string;
  type: 'RECORDING' | 'PHOTO' | 'VIDEO' | 'FORM';
  agreed: number;
  agreed_at: string | null;
  blur_faces: number;
  /** FORM rows: which wording of the full consent form the client read. */
  form_version: string | null;
}

export type MediaKind = 'PHOTO' | 'VIDEO' | 'DOCUMENT';
export interface Media extends Synced {
  client_id: string;
  visit_id: string | null;
  kind: MediaKind;
  caption: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  blur_faces: number;
  /** Face areas marked by hand: JSON BlurRegion[] (0..1 of width and height). */
  blur_regions: string | null;
  consent_id: string | null;
  file_path: string | null;
  /** Set by the server once the blur is burned into the stored file. */
  blurred_at: string | null;
  local_uri: string | null;
  uploaded: number;
}

export interface Recording extends Synced {
  visit_id: string;
  duration_s: number;
  file_path: string | null;
  transcript: string | null;
  /** Server speech-to-text with times: JSON [{start, end, text}]. */
  transcript_segments: string | null;
  /** Overview lines: JSON [{text, block}]. */
  summary: string | null;
  local_uri: string | null;
  uploaded: number;
}
export interface RecordingWithVisit extends Recording {
  visit_date: string;
  visit_type: VisitType;
  client_id: string;
  client_name: string;
}

/** A face area marked by hand on a photo, as fractions of the photo's width and height. */
export interface BlurRegion {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type ReportStatus = 'DRAFT' | 'SENT' | 'READ';
/** A short Social Work Report for one visit, drafted from the transcript and sent to the admin. */
export interface Report extends Synced {
  visit_id: string;
  client_id: string;
  staff_id: string | null;
  recording_id: string | null;
  report_date: string;
  worker_agency: string | null;
  purpose_sources: string | null;
  background: string | null;
  wishes_feelings: string | null;
  facts_observations: string | null;
  analysis: string | null;
  /** One step per line. */
  next_steps: string | null;
  review_date: string | null;
  status: ReportStatus;
  sent_at: string | null;
  read_at: string | null;
  read_by: string | null;
}
export interface ReportWithClient extends Report {
  client_name: string;
  client_no: string | null;
  staff_name: string | null;
}
