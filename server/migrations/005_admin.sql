-- Admin side (December 2026): report review, history check, funds and donations, volunteers, and the admin calendar
-- (meetings, events, goods deliveries). Every change is additive. New synced tables follow the same pattern as the rest:
-- device UUID ids, created_by/updated_by, updated_at for last-write-wins, deleted_at for soft deletes,
-- and server_updated_at for pulls.

-- Staff accounts: the admin can turn an account off, and change its email or password (logged in audit_log).
ALTER TABLE staff
  ADD COLUMN active TINYINT(1) NOT NULL DEFAULT 1 AFTER role,
  ADD COLUMN password_changed_at DATETIME(3) NULL AFTER password_hash,
  ADD COLUMN password_changed_by CHAR(36) NULL AFTER password_changed_at;

-- Report review: approve, or reject with a reason the caseworker reads before sending it again.
ALTER TABLE reports
  MODIFY status ENUM('DRAFT','SENT','READ','APPROVED','REJECTED') NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN reviewed_by CHAR(36) NULL AFTER read_by,
  ADD COLUMN reviewed_at DATETIME(3) NULL AFTER reviewed_by,
  ADD COLUMN review_note TEXT NULL AFTER reviewed_at,
  ADD CONSTRAINT ck_reports_reject_reason CHECK (status <> 'REJECTED' OR (review_note IS NOT NULL AND review_note <> ''));

-- Every approve, reject and admin edit, so a report sent back and sent again keeps its history.
-- changed_fields is a JSON list of the report parts the admin edited.
CREATE TABLE IF NOT EXISTS report_reviews (
  id CHAR(36) NOT NULL PRIMARY KEY,
  report_id CHAR(36) NOT NULL,
  admin_id CHAR(36) NOT NULL,
  action ENUM('APPROVE','REJECT','EDIT') NOT NULL,
  reason TEXT NULL,
  changed_fields TEXT NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_rr_report (report_id),
  KEY ix_rr_server_updated (server_updated_at),
  CONSTRAINT ck_rr_reject_reason CHECK (action <> 'REJECT' OR (reason IS NOT NULL AND reason <> ''))
);

-- History check: find a person by IC or name among clients and family members.
ALTER TABLE family_members
  ADD KEY ix_family_ic (ic_no),
  ADD KEY ix_family_name (name);

-- Funds and donations. The admin home shows the day's total: SUM(amount) WHERE received_on = today.
CREATE TABLE IF NOT EXISTS donors (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  kind ENUM('PERSON','COMPANY','GRANT','GROUP','ANONYMOUS') NOT NULL DEFAULT 'PERSON',
  phone VARCHAR(40) NULL,
  email VARCHAR(190) NULL,
  notes TEXT NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_donors_name (name),
  KEY ix_donors_server_updated (server_updated_at)
);

-- donor_id NULL means a walk-in or unknown donor. amount is in RM (for goods, an estimated value if known).
CREATE TABLE IF NOT EXISTS donations (
  id CHAR(36) NOT NULL PRIMARY KEY,
  donor_id CHAR(36) NULL,
  donor_name VARCHAR(160) NULL,
  received_on DATE NOT NULL,
  type ENUM('MONEY','GOODS') NOT NULL DEFAULT 'MONEY',
  amount DECIMAL(12,2) NULL,
  method ENUM('CASH','BANK_TRANSFER','ONLINE','CHEQUE','IN_KIND') NULL,
  reference_no VARCHAR(80) NULL,
  goods_description VARCHAR(255) NULL,
  purpose VARCHAR(120) NULL,
  notes TEXT NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_donations_day (received_on),
  KEY ix_donations_donor (donor_id),
  KEY ix_donations_server_updated (server_updated_at)
);

-- Volunteers don't sign in. The admin calls them from the volunteer list.
-- available_days is a comma list such as SAT,SUN.
CREATE TABLE IF NOT EXISTS volunteers (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  area VARCHAR(120) NULL,
  has_vehicle TINYINT(1) NOT NULL DEFAULT 0,
  available_days VARCHAR(60) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  notes TEXT NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_volunteers_area (area),
  KEY ix_volunteers_server_updated (server_updated_at)
);

-- Admin calendar: meetings, events and goods deliveries. Caseworker home visits stay in visits.
-- client_id is set for a delivery to a client's home.
CREATE TABLE IF NOT EXISTS events (
  id CHAR(36) NOT NULL PRIMARY KEY,
  type ENUM('MEETING','EVENT','DELIVERY') NOT NULL,
  title VARCHAR(160) NOT NULL,
  event_date DATE NOT NULL,
  start_time VARCHAR(5) NULL,
  end_time VARCHAR(5) NULL,
  location VARCHAR(255) NULL,
  latitude DECIMAL(9,6) NULL,
  longitude DECIMAL(9,6) NULL,
  client_id CHAR(36) NULL,
  goods_description VARCHAR(255) NULL,
  volunteers_needed INT NOT NULL DEFAULT 0,
  status ENUM('PLANNED','DONE','CANCELLED') NOT NULL DEFAULT 'PLANNED',
  notes TEXT NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY ix_events_type_date (type, event_date),
  KEY ix_events_client (client_id),
  KEY ix_events_server_updated (server_updated_at)
);

-- Staff invited to a meeting or event.
CREATE TABLE IF NOT EXISTS event_staff (
  id CHAR(36) NOT NULL PRIMARY KEY,
  event_id CHAR(36) NOT NULL,
  staff_id CHAR(36) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_es_pair (event_id, staff_id),
  KEY ix_es_staff (staff_id),
  KEY ix_es_server_updated (server_updated_at)
);

-- Volunteers asked to help. The schedule shows green when CONFIRMED rows reach volunteers_needed, red otherwise.
CREATE TABLE IF NOT EXISTS event_volunteers (
  id CHAR(36) NOT NULL PRIMARY KEY,
  event_id CHAR(36) NOT NULL,
  volunteer_id CHAR(36) NOT NULL,
  status ENUM('ASKED','CONFIRMED','DECLINED') NOT NULL DEFAULT 'ASKED',
  called_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  server_updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_ev_pair (event_id, volunteer_id),
  KEY ix_ev_volunteer (volunteer_id),
  KEY ix_ev_server_updated (server_updated_at)
);
