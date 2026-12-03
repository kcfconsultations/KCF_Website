CREATE UNIQUE INDEX IF NOT EXISTS "user_singleton_office_unique"
  ON "user" USING btree ("role")
  WHERE ("role" = 'office');
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "admin_invites_singleton_office_unique"
  ON "admin_invites" USING btree ("role")
  WHERE ("role" = 'office' AND "accepted_at" IS NULL);
