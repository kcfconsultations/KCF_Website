CREATE TABLE IF NOT EXISTS "event_campaigns" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL,
  "title" text NOT NULL,
  "registration_open" boolean DEFAULT true NOT NULL,
  "form_schema" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "event_campaigns_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "event_registrations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "campaign_id" uuid NOT NULL,
  "request_id" uuid NOT NULL,
  "full_name" text NOT NULL,
  "roll_no" text NOT NULL,
  "email" text NOT NULL,
  "year_of_study" text NOT NULL,
  "domain" text NOT NULL,
  "extra_fields" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "short_code" text NOT NULL,
  "qr_token" text NOT NULL,
  "status" text DEFAULT 'registered' NOT NULL,
  "source" text DEFAULT 'online' NOT NULL,
  "checked_in_at" timestamp with time zone,
  "checked_in_by" text,
  "nominated_at" timestamp with time zone,
  "nominated_by" text,
  "invite_sent_at" timestamp with time zone,
  "invite_job_id" uuid,
  "ip_hash" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "event_registrations_request_id_unique" UNIQUE("request_id"),
  CONSTRAINT "event_registrations_short_code_unique" UNIQUE("short_code"),
  CONSTRAINT "event_registrations_qr_token_unique" UNIQUE("qr_token")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "event_evaluations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "registration_id" uuid NOT NULL,
  "proctor_user_id" text NOT NULL,
  "proctor_name" text NOT NULL,
  "criteria" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "total_marks" integer DEFAULT 0 NOT NULL,
  "max_total_marks" integer DEFAULT 0 NOT NULL,
  "overall_comment" text DEFAULT '' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_campaign_id_event_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."event_campaigns"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_checked_in_by_user_id_fk" FOREIGN KEY ("checked_in_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_nominated_by_user_id_fk" FOREIGN KEY ("nominated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "event_evaluations" ADD CONSTRAINT "event_evaluations_registration_id_event_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."event_registrations"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "event_evaluations" ADD CONSTRAINT "event_evaluations_proctor_user_id_user_id_fk" FOREIGN KEY ("proctor_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "event_reg_campaign_roll_unique" ON "event_registrations" USING btree ("campaign_id", lower("roll_no"));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "event_reg_campaign_email_unique" ON "event_registrations" USING btree ("campaign_id", lower("email"));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "event_reg_campaign_status_idx" ON "event_registrations" USING btree ("campaign_id", "status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "event_reg_campaign_domain_idx" ON "event_registrations" USING btree ("campaign_id", "domain");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "event_reg_campaign_year_idx" ON "event_registrations" USING btree ("campaign_id", "year_of_study");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "event_reg_created_idx" ON "event_registrations" USING btree ("created_at");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "event_eval_reg_proctor_unique" ON "event_evaluations" USING btree ("registration_id", "proctor_user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "event_eval_registration_idx" ON "event_evaluations" USING btree ("registration_id");
