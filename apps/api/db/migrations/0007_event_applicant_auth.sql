CREATE TABLE IF NOT EXISTS "event_applicants" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "google_sub" text NOT NULL,
  "email" text NOT NULL,
  "name" text NOT NULL,
  "avatar_url" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "last_login_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "event_applicants_google_sub_unique" UNIQUE("google_sub")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "event_applicant_sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "applicant_id" uuid NOT NULL,
  "token_hash" text NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "event_applicant_sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "event_applicant_sessions" ADD CONSTRAINT "event_applicant_sessions_applicant_id_event_applicants_id_fk" FOREIGN KEY ("applicant_id") REFERENCES "public"."event_applicants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "event_applicants_email_lower_unique" ON "event_applicants" USING btree (lower("email"));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "event_applicant_sessions_applicant_idx" ON "event_applicant_sessions" USING btree ("applicant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "event_applicant_sessions_expires_idx" ON "event_applicant_sessions" USING btree ("expires_at");
