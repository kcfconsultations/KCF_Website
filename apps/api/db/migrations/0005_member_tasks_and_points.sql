CREATE TABLE "point_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"assignment_id" uuid,
	"points" integer NOT NULL,
	"period_month" text NOT NULL,
	"source_type" text NOT NULL,
	"actor_id" text,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "task_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL,
	"assignee_id" text NOT NULL,
	"status" text DEFAULT 'assigned' NOT NULL,
	"submission_note" text DEFAULT '' NOT NULL,
	"submission_links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"first_submitted_at" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	"is_late" boolean DEFAULT false NOT NULL,
	"late_delay_seconds" integer DEFAULT 0 NOT NULL,
	"late_fallback" boolean DEFAULT false NOT NULL,
	"awarded_points" integer,
	"evaluated_by" text,
	"evaluated_at" timestamp with time zone,
	"evaluation_feedback" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"deadline" timestamp with time zone NOT NULL,
	"max_points" integer NOT NULL,
	"auto_award_points" boolean DEFAULT false NOT NULL,
	"priority" text DEFAULT 'medium' NOT NULL,
	"created_by" text NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "point_ledger" ADD CONSTRAINT "point_ledger_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "point_ledger" ADD CONSTRAINT "point_ledger_assignment_id_task_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."task_assignments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_assignments" ADD CONSTRAINT "task_assignments_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_assignments" ADD CONSTRAINT "task_assignments_assignee_id_user_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_assignments" ADD CONSTRAINT "task_assignments_evaluated_by_user_id_fk" FOREIGN KEY ("evaluated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "point_ledger_assignment_unique" ON "point_ledger" USING btree ("assignment_id") WHERE "point_ledger"."assignment_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "point_ledger_user_month_idx" ON "point_ledger" USING btree ("user_id","period_month");--> statement-breakpoint
CREATE INDEX "point_ledger_month_idx" ON "point_ledger" USING btree ("period_month");--> statement-breakpoint
CREATE UNIQUE INDEX "task_assignment_unique" ON "task_assignments" USING btree ("task_id","assignee_id");--> statement-breakpoint
CREATE INDEX "task_assignment_assignee_status_idx" ON "task_assignments" USING btree ("assignee_id","status");--> statement-breakpoint
CREATE INDEX "task_assignment_status_submitted_idx" ON "task_assignments" USING btree ("status","submitted_at");--> statement-breakpoint
CREATE INDEX "task_assignment_first_submitted_idx" ON "task_assignments" USING btree ("first_submitted_at");--> statement-breakpoint
CREATE INDEX "tasks_deadline_idx" ON "tasks" USING btree ("deadline");--> statement-breakpoint
CREATE INDEX "tasks_creator_created_idx" ON "tasks" USING btree ("created_by","created_at");
--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_max_points_positive" CHECK ("max_points" > 0);--> statement-breakpoint
ALTER TABLE "task_assignments" ADD CONSTRAINT "task_assignments_awarded_nonnegative" CHECK ("awarded_points" IS NULL OR "awarded_points" >= 0);--> statement-breakpoint
ALTER TABLE "point_ledger" ADD CONSTRAINT "point_ledger_points_check" CHECK (("assignment_id" IS NOT NULL AND "points" >= 0) OR ("assignment_id" IS NULL AND "points" <> 0));
