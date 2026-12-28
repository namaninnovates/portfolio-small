-- Run after add_qr_scans.sql. Safe to run more than once.
INSERT INTO "qr_codes" ("code", "label", "destination", "active")
VALUES ('s1', 'Free skill video', '/free-skill', true)
ON CONFLICT ("code") DO NOTHING;
