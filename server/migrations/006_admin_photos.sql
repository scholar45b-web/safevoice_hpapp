-- Photos for the admin side (December 2026): pictures of a donation (goods, a cheque handover) or of a drive or event.
-- A media row now belongs to a client (as before), or to an event or a donation instead, so client_id may be empty.
-- Caseworker phones only pull media of their own clients, so these admin photos stay on admin phones.
ALTER TABLE media
  MODIFY client_id CHAR(36) NULL,
  ADD COLUMN event_id CHAR(36) NULL AFTER visit_id,
  ADD COLUMN donation_id CHAR(36) NULL AFTER event_id,
  ADD KEY ix_media_event (event_id),
  ADD KEY ix_media_donation (donation_id);
