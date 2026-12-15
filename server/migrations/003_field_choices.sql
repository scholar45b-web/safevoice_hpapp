-- Field choices agreed after the SafeVoice preview (December 2026). Every change is additive.

-- Address search: details a searched address often lacks, written in by the caseworker.
-- address_note holds directions (e.g. "blue gate after the surau"); address_label is Home, Longhouse,
-- Relative's house or Other. (Comments stay on their own lines: the migration runner splits on a ; at line end.)
ALTER TABLE clients
  ADD COLUMN address_building VARCHAR(120) NULL AFTER address,
  ADD COLUMN address_unit VARCHAR(60) NULL AFTER address_building,
  ADD COLUMN address_note VARCHAR(300) NULL AFTER address_unit,
  ADD COLUMN address_label VARCHAR(30) NULL AFTER address_note;

-- Face blur: areas a caseworker marked by hand (JSON list of boxes, 0..1 of the photo's width and height),
-- and when the server burned the blur into the stored file. blur_faces = 1 with no regions means "blur later":
-- the server finds the faces itself.
ALTER TABLE media
  ADD COLUMN blur_regions TEXT NULL AFTER blur_faces,
  ADD COLUMN blurred_at DATETIME(3) NULL AFTER blur_regions;

-- Full consent form: one FORM row per visit, with the version of the wording the client read.
ALTER TABLE consents
  MODIFY type ENUM('RECORDING','PHOTO','VIDEO','FORM') NOT NULL,
  ADD COLUMN form_version VARCHAR(20) NULL AFTER blur_faces;

-- Translator overview: speech-to-text with times (JSON [{start, end, text}]) and the overview lines
-- (JSON [{text, block}]). Both written by the server.
ALTER TABLE recordings
  ADD COLUMN transcript_segments MEDIUMTEXT NULL AFTER transcript,
  ADD COLUMN summary TEXT NULL AFTER transcript_segments;
