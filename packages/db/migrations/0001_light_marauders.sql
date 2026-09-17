CREATE INDEX "account_user_idx" ON "account" USING btree ("userId");--> statement-breakpoint
CREATE UNIQUE INDEX "account_provider_unique" ON "account" USING btree ("providerId","accountId");--> statement-breakpoint
CREATE INDEX "audit_created_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "inquiry_created_idx" ON "inquiries" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "inquiry_status_idx" ON "inquiries" USING btree ("status");--> statement-breakpoint
CREATE INDEX "media_url_idx" ON "media_assets" USING btree ("url");--> statement-breakpoint
CREATE INDEX "outbox_ready_idx" ON "outbox_jobs" USING btree ("status","available_at");--> statement-breakpoint
CREATE INDEX "outbox_lease_idx" ON "outbox_jobs" USING btree ("status","locked_at");--> statement-breakpoint
CREATE INDEX "rate_limit_expiry_idx" ON "rate_limits" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "session_user_idx" ON "session" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");