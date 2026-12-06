CREATE TABLE IF NOT EXISTS "event_feedback" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "campaign_id" uuid NOT NULL REFERENCES "event_campaigns"("id") ON DELETE cascade,
  "registration_id" uuid NOT NULL UNIQUE REFERENCES "event_registrations"("id") ON DELETE cascade,
  "rating" integer NOT NULL CHECK ("rating" >= 1 AND "rating" <= 5),
  "comment" text DEFAULT '' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "event_feedback_campaign_created_idx" ON "event_feedback" USING btree ("campaign_id", "created_at");
