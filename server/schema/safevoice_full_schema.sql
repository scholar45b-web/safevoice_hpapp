-- =====================================================================================================================
-- SafeVoice: the whole MySQL model in one file (caseworker app + admin side), December 2026.
-- MySQL 8 / MariaDB 10.6+, utf8mb4.
--
-- This is the same database that server/migrations/001 to 006 build step by step. Use it to read the model, draw the ERD,
-- or create a fresh empty database in one go:   mysql -u root -p < server/schema/safevoice_full_schema.sql
-- The running server still uses the migrations (npm run migrate), so don't run both on the same database.
--
-- Rules every synced table follows (the phone works offline and syncs later):
--   id                 CHAR(36) UUID made on the phone, never AUTO_INCREMENT, so offline phones never clash
--   created_at/updated_at   phone clock; updated_at decides last-write-wins
--   deleted_at         soft delete; rows are never removed, so deletes sync too
--   created_by/updated_by   staff.id of who made or changed the row
--   server_updated_at  server clock; /sync/pull sends rows changed after the phone's last pull
-- Human-readable codes (client_no SV-0001, staff_no SW-0427) are separate unique columns.
--
-- Relationships are listed above each table ("-> table.id"). They are not FOREIGN KEY constraints, because a phone
-- may push a child row before another phone's parent row arrives. The optional block at the end adds them for a
-- reporting copy of the database.
-- =====================================================================================================================

CREATE DATABASE IF NOT EXISTS safevoice CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE safevoice;

-- ---------------------------------------------------------------------------------------------------------------------
-- 1. People who sign in (caseworkers and admins). Clients and volunteers never sign in, so they are not here.
--    role replaces a separate role table: there are only two, and the server checks them on every request.
-- ---------------------------------------------------------------------------------------------------------------------
CREATE TABLE staff (
  id                  CHAR(36)     NOT NULL PRIMARY KEY,
  staff_no            VARCHAR(40)  NULL,                          -- code shown on screen, e.g. SW-0427
  name                VARCHAR(120) NOT NULL,
  email               VARCHAR(190) NOT NULL,                      -- sign-in; admin can change it
  password_hash       VARCHAR(100) NOT NULL,                      -- bcrypt; never sent to phones
  password_changed_at DATETIME(3)  NULL,
  password_changed_by CHAR(36)     NULL,                          -- -> staff.id (the admin who reset it)
  role                ENUM('CASEWORKER','ADMIN') NOT NULL DEFAULT 'CASEWORKER',
  active              TINYINT(1)   NOT NULL DEFAULT 1,            -- 0 = switched off, can't sign in
  area                VARCHAR(120) NULL,                          -- caseworkers see clients in their area
  branch              VARCHAR(120) NULL,
  phone               VARCHAR(40)  NULL,
  created_at          DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at          DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  server_updated_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_staff_email (email),
  KEY ix_staff_server_updated (server_updated_at)
);

-- Counters for codes such as client_no (SV-0044).
CREATE TABLE sequences (
  name  VARCHAR(40) NOT NULL PRIMARY KEY,
  value INT         NOT NULL
);

-- Who changed what, written by the server on every synced change and every admin account change.
-- staff_id -> staff.id ; record_id -> the changed row's id in table_name
CREATE TABLE audit_log (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  staff_id   CHAR(36)    NULL,
  action     VARCHAR(40) NOT NULL,                                -- create, update, change_email, reset_password, ...
  table_name VARCHAR(40) NOT NULL,
  record_id  CHAR(36)    NOT NULL,
  at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY ix_audit_record (table_name, record_id)
);

-- ---------------------------------------------------------------------------------------------------------------------
-- 2. Clients and their families (caseworker app: Clients, client profile, Add client)
-- ---------------------------------------------------------------------------------------------------------------------
-- linked_client_id -> clients.id (a past applicant's family) ; created_by/updated_by -> staff.id
CREATE TABLE clients (
  id                  CHAR(36)     NOT NULL PRIMARY KEY,
  client_no           VARCHAR(20)  NULL,                          -- SV-0001, given by the server on first sync
  full_name           VARCHAR(160) NOT NULL,
  ic_no               VARCHAR(20)  NULL,                          -- MyKad number; one client per IC
  phone               VARCHAR(40)  NULL,
  address             VARCHAR(255) NULL,
  address_building    VARCHAR(120) NULL,
  address_unit        VARCHAR(60)  NULL,
  address_note        VARCHAR(300) NULL,                          -- directions, e.g. blue gate after the surau
  address_label       VARCHAR(30)  NULL,                          -- Home, Longhouse, Relative's house, Other
  area                VARCHAR(120) NULL,
  latitude            DECIMAL(9,6) NULL,
  longitude           DECIMAL(9,6) NULL,
  tags                TEXT         NULL,                          -- JSON list, e.g. ["Elderly","Single Parent"]
  community_project   VARCHAR(120) NULL,
  linked_client_id    CHAR(36)     NULL,
  linked_relationship VARCHAR(60)  NULL,
  case_status         ENUM('PENDING','ACTIVE','REVIEW_DUE','INACTIVE','APPROVED','REJECTED','ONE_OFF','CLOSED') NOT NULL DEFAULT 'PENDING',
  archived_at         DATETIME(3)  NULL,                          -- archive instead of delete
  next_review_date    DATE         NULL,
  notes               TEXT         NULL,
  created_at          DATETIME(3)  NOT NULL,
  updated_at          DATETIME(3)  NOT NULL,
  deleted_at          DATETIME(3)  NULL,
  created_by          CHAR(36)     NULL,
  updated_by          CHAR(36)     NULL,
  server_updated_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_clients_client_no (client_no),
  UNIQUE KEY uq_clients_ic_no (ic_no),
  KEY ix_clients_area (area),
  KEY ix_clients_name (full_name),
  KEY ix_clients_linked (linked_client_id),
  KEY ix_clients_status (case_status, archived_at),
  KEY ix_clients_updated (updated_at),
  KEY ix_clients_server_updated (server_updated_at)
);

-- client_id -> clients.id
CREATE TABLE family_members (
  id                CHAR(36)     NOT NULL PRIMARY KEY,
  client_id         CHAR(36)     NOT NULL,
  name              VARCHAR(160) NOT NULL,
  ic_no             VARCHAR(20)  NULL,
  relationship      VARCHAR(60)  NULL,                            -- Son, Daughter, Spouse, ...
  created_at        DATETIME(3)  NOT NULL,
  updated_at        DATETIME(3)  NOT NULL,
  deleted_at        DATETIME(3)  NULL,
  created_by        CHAR(36)     NULL,
  updated_by        CHAR(36)     NULL,
  server_updated_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_family_client (client_id),
  KEY ix_family_ic (ic_no),                                       -- admin history check
  KEY ix_family_name (name),
  KEY ix_family_server_updated (server_updated_at)
);

-- ---------------------------------------------------------------------------------------------------------------------
-- 3. Home visits = bookings (caseworker app: Today, Schedule, Add booking). The schedule screen is a list of these rows,
--    so there is no separate schedule or bookings table.
-- ---------------------------------------------------------------------------------------------------------------------
-- client_id -> clients.id ; staff_id -> staff.id (the caseworker going)
CREATE TABLE visits (
  id                CHAR(36)     NOT NULL PRIMARY KEY,
  client_id         CHAR(36)     NOT NULL,
  staff_id          CHAR(36)     NULL,
  visit_date        DATE         NOT NULL,
  time_slot         VARCHAR(40)  NULL,                            -- e.g. 09:00 - 12:00
  address           VARCHAR(255) NULL,
  type              ENUM('INITIAL','FOLLOW_UP','REASSESSMENT') NOT NULL DEFAULT 'INITIAL',
  status            ENUM('PLANNED','CONFIRMED','DONE','CANCELLED') NOT NULL DEFAULT 'PLANNED',
  phone_confirmed   TINYINT(1)   NOT NULL DEFAULT 0,
  created_at        DATETIME(3)  NOT NULL,
  updated_at        DATETIME(3)  NOT NULL,
  deleted_at        DATETIME(3)  NULL,
  created_by        CHAR(36)     NULL,
  updated_by        CHAR(36)     NULL,
  server_updated_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_visits_staff_date (staff_id, visit_date),
  KEY ix_visits_client (client_id),
  KEY ix_visits_server_updated (server_updated_at)
);

-- The house visit form and interview tools. visit_id -> visits.id
CREATE TABLE visit_notes (
  id                CHAR(36)      NOT NULL PRIMARY KEY,
  visit_id          CHAR(36)      NOT NULL,
  adults            INT           NULL,
  children          INT           NULL,
  family_background TEXT          NULL,
  household_income  DECIMAL(10,2) NULL,
  income_sources    TEXT          NULL,                           -- JSON list
  monthly_expenses  DECIMAL(10,2) NULL,
  living_conditions TEXT          NULL,
  observations      TEXT          NULL,
  safety_notes      TEXT          NULL,
  sop_criteria      TEXT          NULL,                           -- JSON { criterionKey: true/false }
  tool              ENUM('STANDARD','CHILDREN','ELDERLY','SPECIAL') NULL,
  mood              ENUM('SAD','NEUTRAL','HAPPY') NULL,
  mood_check        ENUM('SAD','NEUTRAL','HAPPY') NULL,
  answers           TEXT          NULL,                           -- JSON answers per interview tool
  created_at        DATETIME(3)   NOT NULL,
  updated_at        DATETIME(3)   NOT NULL,
  deleted_at        DATETIME(3)   NULL,
  created_by        CHAR(36)      NULL,
  updated_by        CHAR(36)      NULL,
  server_updated_at DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_notes_visit (visit_id),
  KEY ix_notes_server_updated (server_updated_at)
);

-- Consent per visit (recording, photo, video, and the full consent form). visit_id -> visits.id
CREATE TABLE consents (
  id                CHAR(36)    NOT NULL PRIMARY KEY,
  visit_id          CHAR(36)    NOT NULL,
  type              ENUM('RECORDING','PHOTO','VIDEO','FORM') NOT NULL,
  agreed            TINYINT(1)  NOT NULL,
  agreed_at         DATETIME(3) NULL,
  blur_faces        TINYINT(1)  NOT NULL DEFAULT 0,
  form_version      VARCHAR(20) NULL,                             -- wording the client read
  created_at        DATETIME(3) NOT NULL,
  updated_at        DATETIME(3) NOT NULL,
  deleted_at        DATETIME(3) NULL,
  created_by        CHAR(36)    NULL,
  updated_by        CHAR(36)    NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_consents_visit (visit_id),
  KEY ix_consents_server_updated (server_updated_at)
);

-- Voice recordings and their transcripts. visit_id -> visits.id. Audio files live on disk, path set by the server.
CREATE TABLE recordings (
  id                  CHAR(36)     NOT NULL PRIMARY KEY,
  visit_id            CHAR(36)     NOT NULL,
  duration_s          INT          NOT NULL DEFAULT 0,
  file_path           VARCHAR(255) NULL,
  transcript          MEDIUMTEXT   NULL,
  transcript_segments MEDIUMTEXT   NULL,                          -- JSON [{start, end, text}]
  summary             TEXT         NULL,                          -- JSON [{text, block}]
  created_at          DATETIME(3)  NOT NULL,
  updated_at          DATETIME(3)  NOT NULL,
  deleted_at          DATETIME(3)  NULL,
  created_by          CHAR(36)     NULL,
  updated_by          CHAR(36)     NULL,
  server_updated_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_recordings_visit (visit_id),
  KEY ix_recordings_server_updated (server_updated_at)
);

-- Photos, videos and observation documents. Each belongs to a client (caseworker photos), or to an event or a donation
-- (admin photos of drives and gifts, which never reach caseworker phones).
-- client_id -> clients.id ; visit_id -> visits.id ; event_id -> events.id ; donation_id -> donations.id ; consent_id -> consents.id
CREATE TABLE media (
  id                CHAR(36)     NOT NULL PRIMARY KEY,
  client_id         CHAR(36)     NULL,
  visit_id          CHAR(36)     NULL,
  event_id          CHAR(36)     NULL,
  donation_id       CHAR(36)     NULL,
  kind              ENUM('PHOTO','VIDEO','DOCUMENT') NOT NULL,
  caption           VARCHAR(255) NULL,
  mime_type         VARCHAR(100) NULL,
  size_bytes        BIGINT       NULL,
  blur_faces        TINYINT(1)   NOT NULL DEFAULT 0,
  blur_regions      TEXT         NULL,                            -- JSON boxes marked by hand
  blurred_at        DATETIME(3)  NULL,
  consent_id        CHAR(36)     NULL,
  file_path         VARCHAR(255) NULL,
  created_at        DATETIME(3)  NOT NULL,
  updated_at        DATETIME(3)  NOT NULL,
  deleted_at        DATETIME(3)  NULL,
  created_by        CHAR(36)     NULL,
  updated_by        CHAR(36)     NULL,
  server_updated_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_media_client (client_id),
  KEY ix_media_visit (visit_id),
  KEY ix_media_event (event_id),
  KEY ix_media_donation (donation_id),
  KEY ix_media_updated (updated_at),
  KEY ix_media_server_updated (server_updated_at)
);

-- ---------------------------------------------------------------------------------------------------------------------
-- 4. Visit reports: written by the caseworker, reviewed by the admin.
--    DRAFT (phone) -> SENT -> READ (admin opened) -> APPROVED, or REJECTED with a reason -> fixed and SENT again.
-- ---------------------------------------------------------------------------------------------------------------------
-- visit_id -> visits.id ; client_id -> clients.id ; staff_id -> staff.id ; recording_id -> recordings.id
-- read_by, reviewed_by -> staff.id
CREATE TABLE reports (
  id                 CHAR(36)     NOT NULL PRIMARY KEY,
  visit_id           CHAR(36)     NOT NULL,
  client_id          CHAR(36)     NOT NULL,
  staff_id           CHAR(36)     NULL,
  recording_id       CHAR(36)     NULL,
  report_date        DATE         NOT NULL,
  worker_agency      VARCHAR(200) NULL,
  purpose_sources    TEXT         NULL,
  background         TEXT         NULL,
  wishes_feelings    TEXT         NULL,
  facts_observations TEXT         NULL,
  analysis           TEXT         NULL,
  next_steps         TEXT         NULL,                           -- one step per line
  review_date        DATE         NULL,
  status             ENUM('DRAFT','SENT','READ','APPROVED','REJECTED') NOT NULL DEFAULT 'DRAFT',
  sent_at            DATETIME(3)  NULL,
  read_at            DATETIME(3)  NULL,
  read_by            CHAR(36)     NULL,
  reviewed_by        CHAR(36)     NULL,
  reviewed_at        DATETIME(3)  NULL,
  review_note        TEXT         NULL,                           -- the reason, required on REJECTED
  created_at         DATETIME(3)  NOT NULL,
  updated_at         DATETIME(3)  NOT NULL,
  deleted_at         DATETIME(3)  NULL,
  created_by         CHAR(36)     NULL,
  updated_by         CHAR(36)     NULL,
  server_updated_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_reports_visit (visit_id),
  KEY ix_reports_client (client_id),
  KEY ix_reports_status (status),
  KEY ix_reports_server_updated (server_updated_at),
  CONSTRAINT ck_reports_reject_reason CHECK (status <> 'REJECTED' OR (review_note IS NOT NULL AND review_note <> ''))
);

-- Every approve, reject and admin edit. report_id -> reports.id ; admin_id -> staff.id
CREATE TABLE report_reviews (
  id                CHAR(36)    NOT NULL PRIMARY KEY,
  report_id         CHAR(36)    NOT NULL,
  admin_id          CHAR(36)    NOT NULL,
  action            ENUM('APPROVE','REJECT','EDIT') NOT NULL,
  reason            TEXT        NULL,
  changed_fields    TEXT        NULL,                             -- JSON list of edited report parts
  created_at        DATETIME(3) NOT NULL,
  updated_at        DATETIME(3) NOT NULL,
  deleted_at        DATETIME(3) NULL,
  created_by        CHAR(36)    NULL,
  updated_by        CHAR(36)    NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_rr_report (report_id),
  KEY ix_rr_server_updated (server_updated_at),
  CONSTRAINT ck_rr_reject_reason CHECK (action <> 'REJECT' OR (reason IS NOT NULL AND reason <> ''))
);

-- ---------------------------------------------------------------------------------------------------------------------
-- 5. Funds and donations (admin home: SUM(amount) for today)
-- ---------------------------------------------------------------------------------------------------------------------
CREATE TABLE donors (
  id                CHAR(36)     NOT NULL PRIMARY KEY,
  name              VARCHAR(160) NOT NULL,
  kind              ENUM('PERSON','COMPANY','GRANT','GROUP','ANONYMOUS') NOT NULL DEFAULT 'PERSON',
  phone             VARCHAR(40)  NULL,
  email             VARCHAR(190) NULL,
  notes             TEXT         NULL,
  created_at        DATETIME(3)  NOT NULL,
  updated_at        DATETIME(3)  NOT NULL,
  deleted_at        DATETIME(3)  NULL,
  created_by        CHAR(36)     NULL,
  updated_by        CHAR(36)     NULL,
  server_updated_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_donors_name (name),
  KEY ix_donors_server_updated (server_updated_at)
);

-- donor_id -> donors.id (NULL = walk-in; donor_name holds what to show)
CREATE TABLE donations (
  id                CHAR(36)      NOT NULL PRIMARY KEY,
  donor_id          CHAR(36)      NULL,
  donor_name        VARCHAR(160)  NULL,
  received_on       DATE          NOT NULL,
  type              ENUM('MONEY','GOODS') NOT NULL DEFAULT 'MONEY',
  amount            DECIMAL(12,2) NULL,                           -- RM; for goods an estimated value if known
  method            ENUM('CASH','BANK_TRANSFER','ONLINE','CHEQUE','IN_KIND') NULL,
  reference_no      VARCHAR(80)   NULL,
  goods_description VARCHAR(255)  NULL,
  purpose           VARCHAR(120)  NULL,                           -- food aid, school fees, ...
  notes             TEXT          NULL,
  created_at        DATETIME(3)   NOT NULL,
  updated_at        DATETIME(3)   NOT NULL,
  deleted_at        DATETIME(3)   NULL,
  created_by        CHAR(36)      NULL,
  updated_by        CHAR(36)      NULL,
  server_updated_at DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_donations_day (received_on),
  KEY ix_donations_donor (donor_id),
  KEY ix_donations_server_updated (server_updated_at)
);

-- ---------------------------------------------------------------------------------------------------------------------
-- 6. Volunteers and the admin calendar (meetings, events, goods deliveries)
-- ---------------------------------------------------------------------------------------------------------------------
CREATE TABLE volunteers (
  id                CHAR(36)     NOT NULL PRIMARY KEY,
  name              VARCHAR(160) NOT NULL,
  phone             VARCHAR(40)  NOT NULL,
  area              VARCHAR(120) NULL,
  has_vehicle       TINYINT(1)   NOT NULL DEFAULT 0,
  available_days    VARCHAR(60)  NULL,                            -- e.g. SAT,SUN
  active            TINYINT(1)   NOT NULL DEFAULT 1,
  notes             TEXT         NULL,
  created_at        DATETIME(3)  NOT NULL,
  updated_at        DATETIME(3)  NOT NULL,
  deleted_at        DATETIME(3)  NULL,
  created_by        CHAR(36)     NULL,
  updated_by        CHAR(36)     NULL,
  server_updated_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_volunteers_area (area),
  KEY ix_volunteers_server_updated (server_updated_at)
);

-- client_id -> clients.id (a delivery to a client's home)
CREATE TABLE events (
  id                CHAR(36)     NOT NULL PRIMARY KEY,
  type              ENUM('MEETING','EVENT','DELIVERY') NOT NULL,  -- the admin schedule's top toggle
  title             VARCHAR(160) NOT NULL,
  event_date        DATE         NOT NULL,
  start_time        VARCHAR(5)   NULL,                            -- HH:MM
  end_time          VARCHAR(5)   NULL,
  location          VARCHAR(255) NULL,
  latitude          DECIMAL(9,6) NULL,
  longitude         DECIMAL(9,6) NULL,
  client_id         CHAR(36)     NULL,
  goods_description VARCHAR(255) NULL,
  volunteers_needed INT          NOT NULL DEFAULT 0,
  status            ENUM('PLANNED','DONE','CANCELLED') NOT NULL DEFAULT 'PLANNED',
  notes             TEXT         NULL,
  created_at        DATETIME(3)  NOT NULL,
  updated_at        DATETIME(3)  NOT NULL,
  deleted_at        DATETIME(3)  NULL,
  created_by        CHAR(36)     NULL,
  updated_by        CHAR(36)     NULL,
  server_updated_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_events_type_date (type, event_date),
  KEY ix_events_client (client_id),
  KEY ix_events_server_updated (server_updated_at)
);

-- Staff invited to a meeting or event. event_id -> events.id ; staff_id -> staff.id
CREATE TABLE event_staff (
  id                CHAR(36)    NOT NULL PRIMARY KEY,
  event_id          CHAR(36)    NOT NULL,
  staff_id          CHAR(36)    NOT NULL,
  created_at        DATETIME(3) NOT NULL,
  updated_at        DATETIME(3) NOT NULL,
  deleted_at        DATETIME(3) NULL,
  created_by        CHAR(36)    NULL,
  updated_by        CHAR(36)    NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_es_pair (event_id, staff_id),
  KEY ix_es_staff (staff_id),
  KEY ix_es_server_updated (server_updated_at)
);

-- Volunteers asked to help. Green on the schedule when CONFIRMED rows reach events.volunteers_needed, red otherwise.
-- event_id -> events.id ; volunteer_id -> volunteers.id
CREATE TABLE event_volunteers (
  id                CHAR(36)    NOT NULL PRIMARY KEY,
  event_id          CHAR(36)    NOT NULL,
  volunteer_id      CHAR(36)    NOT NULL,
  status            ENUM('ASKED','CONFIRMED','DECLINED') NOT NULL DEFAULT 'ASKED',
  called_at         DATETIME(3) NULL,
  created_at        DATETIME(3) NOT NULL,
  updated_at        DATETIME(3) NOT NULL,
  deleted_at        DATETIME(3) NULL,
  created_by        CHAR(36)    NULL,
  updated_by        CHAR(36)    NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_ev_pair (event_id, volunteer_id),
  KEY ix_ev_volunteer (volunteer_id),
  KEY ix_ev_server_updated (server_updated_at)
);

-- =====================================================================================================================
-- Optional: real FOREIGN KEY constraints, for a reporting or backup copy only (NOT the database phones sync into,
-- where a child row can arrive before its parent). Remove the comment marks to use.
-- =====================================================================================================================
-- ALTER TABLE family_members   ADD CONSTRAINT fk_family_client   FOREIGN KEY (client_id)    REFERENCES clients(id);
-- ALTER TABLE clients          ADD CONSTRAINT fk_clients_linked  FOREIGN KEY (linked_client_id) REFERENCES clients(id);
-- ALTER TABLE visits           ADD CONSTRAINT fk_visits_client   FOREIGN KEY (client_id)    REFERENCES clients(id);
-- ALTER TABLE visits           ADD CONSTRAINT fk_visits_staff    FOREIGN KEY (staff_id)     REFERENCES staff(id);
-- ALTER TABLE visit_notes      ADD CONSTRAINT fk_notes_visit     FOREIGN KEY (visit_id)     REFERENCES visits(id);
-- ALTER TABLE consents         ADD CONSTRAINT fk_consents_visit  FOREIGN KEY (visit_id)     REFERENCES visits(id);
-- ALTER TABLE recordings       ADD CONSTRAINT fk_rec_visit       FOREIGN KEY (visit_id)     REFERENCES visits(id);
-- ALTER TABLE media            ADD CONSTRAINT fk_media_client    FOREIGN KEY (client_id)    REFERENCES clients(id);
-- ALTER TABLE media            ADD CONSTRAINT fk_media_visit     FOREIGN KEY (visit_id)     REFERENCES visits(id);
-- ALTER TABLE media            ADD CONSTRAINT fk_media_consent   FOREIGN KEY (consent_id)   REFERENCES consents(id);
-- ALTER TABLE media            ADD CONSTRAINT fk_media_event     FOREIGN KEY (event_id)     REFERENCES events(id);
-- ALTER TABLE media            ADD CONSTRAINT fk_media_donation  FOREIGN KEY (donation_id)  REFERENCES donations(id);
-- ALTER TABLE reports          ADD CONSTRAINT fk_reports_visit   FOREIGN KEY (visit_id)     REFERENCES visits(id);
-- ALTER TABLE reports          ADD CONSTRAINT fk_reports_client  FOREIGN KEY (client_id)    REFERENCES clients(id);
-- ALTER TABLE reports          ADD CONSTRAINT fk_reports_staff   FOREIGN KEY (staff_id)     REFERENCES staff(id);
-- ALTER TABLE reports          ADD CONSTRAINT fk_reports_rec     FOREIGN KEY (recording_id) REFERENCES recordings(id);
-- ALTER TABLE reports          ADD CONSTRAINT fk_reports_rev     FOREIGN KEY (reviewed_by)  REFERENCES staff(id);
-- ALTER TABLE report_reviews   ADD CONSTRAINT fk_rr_report       FOREIGN KEY (report_id)    REFERENCES reports(id);
-- ALTER TABLE report_reviews   ADD CONSTRAINT fk_rr_admin        FOREIGN KEY (admin_id)     REFERENCES staff(id);
-- ALTER TABLE donations        ADD CONSTRAINT fk_don_donor       FOREIGN KEY (donor_id)     REFERENCES donors(id);
-- ALTER TABLE events           ADD CONSTRAINT fk_events_client   FOREIGN KEY (client_id)    REFERENCES clients(id);
-- ALTER TABLE event_staff      ADD CONSTRAINT fk_es_event        FOREIGN KEY (event_id)     REFERENCES events(id);
-- ALTER TABLE event_staff      ADD CONSTRAINT fk_es_staff        FOREIGN KEY (staff_id)     REFERENCES staff(id);
-- ALTER TABLE event_volunteers ADD CONSTRAINT fk_ev_event        FOREIGN KEY (event_id)     REFERENCES events(id);
-- ALTER TABLE event_volunteers ADD CONSTRAINT fk_ev_volunteer    FOREIGN KEY (volunteer_id) REFERENCES volunteers(id);
-- ALTER TABLE audit_log        ADD CONSTRAINT fk_audit_staff     FOREIGN KEY (staff_id)     REFERENCES staff(id);
