-- Run before deploying the QR scan counter. Safe to run more than once.
BEGIN;

CREATE TABLE IF NOT EXISTS "qr_codes" (
  "code" text PRIMARY KEY,
  "label" text NOT NULL,
  "destination" text NOT NULL,
  "active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp(3) with time zone NOT NULL DEFAULT now()
);

-- No foreign key to qr_codes: scans of unknown codes are saved too.
CREATE TABLE IF NOT EXISTS "qr_scans" (
  "id" text PRIMARY KEY,
  "code" text NOT NULL,
  "scanned_at" timestamp(3) with time zone NOT NULL DEFAULT now(),
  "visitor_id" text NOT NULL,
  "device" text NOT NULL,
  "browser" text NOT NULL,
  "country" text,
  "is_bot" boolean NOT NULL DEFAULT false,
  "is_prefetch" boolean NOT NULL DEFAULT false,
  "user_agent" text
);

CREATE INDEX IF NOT EXISTS "qr_scans_code_scanned_at_idx" ON "qr_scans" ("code", "scanned_at");

INSERT INTO "qr_codes" ("code", "label", "destination", "active")
VALUES ('o1', 'Cartoon outro', '/store', true)
ON CONFLICT ("code") DO NOTHING;

COMMIT;
