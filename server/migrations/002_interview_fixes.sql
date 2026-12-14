-- Changes from the Hope Place interview requirements check (December 2026).
-- Every change is additive: no column is dropped and no client row is ever hard-deleted.

-- Case outcomes Hope Place uses, plus archive (never delete), community-project tag,
-- link to a past applicant's family, and an optional map pin.
ALTER TABLE clients
  MODIFY case_status ENUM('PENDING','ACTIVE','REVIEW_DUE','INACTIVE','APPROVED','REJECTED','ONE_OFF','CLOSED') NOT NULL DEFAULT 'PENDING',
  ADD COLUMN archived_at DATETIME(3) NULL AFTER case_status,
  ADD COLUMN community_project VARCHAR(120) NULL AFTER tags,
  ADD COLUMN linked_client_id CHAR(36) NULL AFTER community_project,
  ADD COLUMN linked_relationship VARCHAR(60) NULL AFTER linked_client_id,
  ADD COLUMN latitude DECIMAL(9,6) NULL AFTER area,
  ADD COLUMN longitude DECIMAL(9,6) NULL AFTER latitude,
  ADD KEY ix_clients_linked (linked_client_id),
  ADD KEY ix_clients_status (case_status, archived_at),
  ADD KEY ix_clients_updated (updated_at);

-- Visit form sections: Family Background, Financial/Household Income, Observations, SOP criteria,
-- and the emoji mood check before the Standard Interview.
ALTER TABLE visit_notes
  ADD COLUMN family_background TEXT NULL AFTER children,
  ADD COLUMN household_income DECIMAL(10,2) NULL AFTER family_background,
  ADD COLUMN income_sources TEXT NULL AFTER household_income,       -- JSON array of strings
  ADD COLUMN monthly_expenses DECIMAL(10,2) NULL AFTER income_sources,
  ADD COLUMN observations TEXT NULL AFTER living_conditions,
  ADD COLUMN sop_criteria TEXT NULL AFTER safety_notes,             -- JSON object { criterionKey: true/false }
  ADD COLUMN mood_check ENUM('SAD','NEUTRAL','HAPPY') NULL AFTER mood;

-- Photo/video consent can ask for faces to be blurred.
ALTER TABLE consents
  ADD COLUMN blur_faces TINYINT(1) NOT NULL DEFAULT 0 AFTER agreed_at;

-- Photos, videos and observation documents captured into the client's file.
CREATE TABLE IF NOT EXISTS media (
  id CHAR(36) NOT NULL PRIMARY KEY,
  client_id CHAR(36) NOT NULL,
  visit_id CHAR(36) NULL,
  kind ENUM('PHOTO','VIDEO','DOCUMENT') NOT NULL,
  caption VARCHAR(255) NULL,
  mime_type VARCHAR(100) NULL,
  size_bytes BIGINT NULL,
  blur_faces TINYINT(1) NOT NULL DEFAULT 0,
  consent_id CHAR(36) NULL,
  file_path VARCHAR(255) NULL,   -- set by the server after upload
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_media_client (client_id),
  KEY ix_media_visit (visit_id),
  KEY ix_media_updated (updated_at),
  KEY ix_media_server_updated (server_updated_at)
);
