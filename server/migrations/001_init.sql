-- SafeVoice schema. Works on MySQL 8 and MariaDB 10.6+.
-- Synced tables use device-generated UUIDs, soft deletes, and two clocks:
--   updated_at        = when the user changed it (device clock, used for last-write-wins)
--   server_updated_at = when the server stored it (used by /sync/pull, never trust device clocks for pulls)

CREATE TABLE IF NOT EXISTS staff (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('CASEWORKER','ADMIN') NOT NULL DEFAULT 'CASEWORKER',
  area VARCHAR(120) NULL,
  branch VARCHAR(120) NULL,
  phone VARCHAR(40) NULL,
  staff_no VARCHAR(40) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_staff_email (email),
  KEY ix_staff_server_updated (server_updated_at)
);

CREATE TABLE IF NOT EXISTS sequences (
  name VARCHAR(40) NOT NULL PRIMARY KEY,
  value INT NOT NULL
);

CREATE TABLE IF NOT EXISTS clients (
  id CHAR(36) NOT NULL PRIMARY KEY,
  client_no VARCHAR(20) NULL,
  full_name VARCHAR(160) NOT NULL,
  ic_no VARCHAR(20) NULL,
  phone VARCHAR(40) NULL,
  address VARCHAR(255) NULL,
  area VARCHAR(120) NULL,
  tags TEXT NULL,                -- JSON array of strings
  case_status ENUM('ACTIVE','REVIEW_DUE','INACTIVE','PENDING') NOT NULL DEFAULT 'PENDING',
  next_review_date DATE NULL,
  notes TEXT NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_clients_client_no (client_no),
  UNIQUE KEY uq_clients_ic_no (ic_no),
  KEY ix_clients_area (area),
  KEY ix_clients_name (full_name),
  KEY ix_clients_server_updated (server_updated_at)
);

CREATE TABLE IF NOT EXISTS family_members (
  id CHAR(36) NOT NULL PRIMARY KEY,
  client_id CHAR(36) NOT NULL,
  name VARCHAR(160) NOT NULL,
  ic_no VARCHAR(20) NULL,
  relationship VARCHAR(60) NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_family_client (client_id),
  KEY ix_family_server_updated (server_updated_at)
);

CREATE TABLE IF NOT EXISTS visits (
  id CHAR(36) NOT NULL PRIMARY KEY,
  client_id CHAR(36) NOT NULL,
  staff_id CHAR(36) NULL,
  visit_date DATE NOT NULL,
  time_slot VARCHAR(40) NULL,
  address VARCHAR(255) NULL,
  type ENUM('INITIAL','FOLLOW_UP','REASSESSMENT') NOT NULL DEFAULT 'INITIAL',
  status ENUM('PLANNED','CONFIRMED','DONE','CANCELLED') NOT NULL DEFAULT 'PLANNED',
  phone_confirmed TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_visits_staff_date (staff_id, visit_date),
  KEY ix_visits_client (client_id),
  KEY ix_visits_server_updated (server_updated_at)
);

CREATE TABLE IF NOT EXISTS visit_notes (
  id CHAR(36) NOT NULL PRIMARY KEY,
  visit_id CHAR(36) NOT NULL,
  adults INT NULL,
  children INT NULL,
  living_conditions TEXT NULL,
  safety_notes TEXT NULL,
  tool ENUM('STANDARD','CHILDREN','ELDERLY','SPECIAL') NULL,
  mood ENUM('SAD','NEUTRAL','HAPPY') NULL,
  answers TEXT NULL,             -- JSON object
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_notes_visit (visit_id),
  KEY ix_notes_server_updated (server_updated_at)
);

CREATE TABLE IF NOT EXISTS consents (
  id CHAR(36) NOT NULL PRIMARY KEY,
  visit_id CHAR(36) NOT NULL,
  type ENUM('RECORDING','PHOTO','VIDEO') NOT NULL,
  agreed TINYINT(1) NOT NULL,
  agreed_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_consents_visit (visit_id),
  KEY ix_consents_server_updated (server_updated_at)
);

CREATE TABLE IF NOT EXISTS recordings (
  id CHAR(36) NOT NULL PRIMARY KEY,
  visit_id CHAR(36) NOT NULL,
  duration_s INT NOT NULL DEFAULT 0,
  file_path VARCHAR(255) NULL,   -- set by the server after upload
  transcript MEDIUMTEXT NULL,    -- set by a future transcription job
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_recordings_visit (visit_id),
  KEY ix_recordings_server_updated (server_updated_at)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  staff_id CHAR(36) NULL,
  action VARCHAR(40) NOT NULL,
  table_name VARCHAR(40) NOT NULL,
  record_id CHAR(36) NOT NULL,
  at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY ix_audit_record (table_name, record_id)
);
