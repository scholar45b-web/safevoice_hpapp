-- Volunteer labels (December 2026): what each volunteer can help with, so the admin can find them fast.
-- A JSON list of short words the admin picks or types, such as ["Barber","Stakeholder","Speaks Iban"].
-- "Has transport" stays in has_vehicle, which deliveries already sort by.
ALTER TABLE volunteers ADD COLUMN labels TEXT NULL AFTER notes;
