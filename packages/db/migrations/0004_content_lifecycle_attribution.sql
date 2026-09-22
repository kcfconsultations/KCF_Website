ALTER TABLE "content_entries" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "content_entries" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD COLUMN "author_email" text;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD COLUMN "publisher" text;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD COLUMN "publisher_email" text;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD COLUMN "actor" text;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD COLUMN "actor_email" text;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD COLUMN "action" text DEFAULT 'save-draft' NOT NULL;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD COLUMN "source_revision_id" uuid;--> statement-breakpoint
-- Previously a published row's author was actually the publishing actor.
-- Preserve that evidence without guessing who wrote its source draft.
UPDATE content_revisions r SET
  actor=r.author,
  actor_email=(SELECT email FROM "user" WHERE id=r.author),
  author_email=CASE WHEN r.published_at IS NULL THEN (SELECT email FROM "user" WHERE id=r.author) ELSE NULL END,
  publisher=CASE WHEN r.published_at IS NOT NULL THEN r.author ELSE NULL END,
  publisher_email=CASE WHEN r.published_at IS NOT NULL THEN (SELECT email FROM "user" WHERE id=r.author) ELSE NULL END,
  action=CASE WHEN r.published_at IS NOT NULL THEN 'legacy-publication' ELSE 'save-draft' END;--> statement-breakpoint
UPDATE content_revisions SET author=NULL
WHERE published_at IS NOT NULL AND author IS DISTINCT FROM 'seed' AND author IS DISTINCT FROM 'demo-seed';
