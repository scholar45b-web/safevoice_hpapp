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

export type CaseStatus = 'ACTIVE' | 'REVIEW_DUE' | 'INACTIVE' | 'PENDING';
export interface Client extends Synced {
  client_no: string | null;
  full_name: string;
  ic_no: string | null;
  phone: string | null;
  address: string | null;
  area: string | null;
  tags: string | null; // JSON array
  case_status: CaseStatus;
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
  living_conditions: string | null;
  safety_notes: string | null;
  tool: Tool | null;
  mood: Mood | null;
  answers: string | null; // JSON object
}

export interface Consent extends Synced {
  visit_id: string;
  type: 'RECORDING' | 'PHOTO' | 'VIDEO';
  agreed: number;
  agreed_at: string | null;
}

export interface Recording extends Synced {
  visit_id: string;
  duration_s: number;
  file_path: string | null;
  transcript: string | null;
  local_uri: string | null;
  uploaded: number;
}
export interface RecordingWithVisit extends Recording {
  visit_date: string;
  visit_type: VisitType;
  client_id: string;
  client_name: string;
}
