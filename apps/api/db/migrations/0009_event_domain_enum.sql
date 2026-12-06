DO $$ BEGIN
  CREATE TYPE "public"."event_domain" AS ENUM (
    'Marketing & Ops',
    'Public & Corporate Relation',
    'Project & R&D',
    'Tech & Creative',
    'Event Management'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DELETE FROM "event_registrations"
WHERE "domain"::text NOT IN (
  'Marketing & Ops',
  'Public & Corporate Relation',
  'Project & R&D',
  'Tech & Creative',
  'Event Management'
);
--> statement-breakpoint
ALTER TABLE "event_registrations"
  ALTER COLUMN "domain" TYPE "public"."event_domain"
  USING "domain"::text::"public"."event_domain";
