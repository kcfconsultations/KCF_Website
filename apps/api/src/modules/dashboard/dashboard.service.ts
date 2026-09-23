import type { Database } from "../../../../../packages/db/src/index.js";

// Only include content that is actually managed in the current admin workspace.
const managedTypes = [
  "member",
  "team",
  "case-study",
  "simulator-case",
  "radar-hotspot",
  "site-settings",
  "ticker-config",
];

export async function dashboard(db: Database, owner: boolean) {
  const [counts, drafts, recent, inquiries, media, settings, jobs] =
    await Promise.all([
      db.query(
        `SELECT e.type, count(*)::int AS count,
        count(*) FILTER (WHERE latest.status='draft')::int AS drafts,
        count(*) FILTER (WHERE EXISTS (
          SELECT 1 FROM content_revisions p
          WHERE p.entry_id=e.id AND p.status='published' AND p.enabled
        ))::int AS published
      FROM content_entries e
      LEFT JOIN LATERAL (SELECT status FROM content_revisions
        WHERE entry_id=e.id ORDER BY version DESC LIMIT 1) latest ON true
      WHERE e.type=ANY($1::text[]) AND e.archived_at IS NULL AND e.deleted_at IS NULL GROUP BY e.type`,
        [managedTypes],
      ),
      db.query(
        `SELECT e.id,e.type,e.slug,r.created_at,
        coalesce(r.payload->>'name',r.payload->>'title',r.payload->>'label',e.slug) AS title
      FROM content_entries e
      JOIN LATERAL (SELECT payload,status,created_at FROM content_revisions
        WHERE entry_id=e.id ORDER BY version DESC LIMIT 1) r ON true
      WHERE e.type=ANY($1::text[]) AND e.archived_at IS NULL AND e.deleted_at IS NULL AND r.status='draft'
      ORDER BY r.created_at DESC,e.id LIMIT 5`,
        [managedTypes],
      ),
      db.query(
        `SELECT e.id,e.type,e.slug,r.published_at,
        coalesce(r.payload->>'name',r.payload->>'title',r.payload->>'label',e.slug) AS title
      FROM content_entries e JOIN content_revisions r ON r.entry_id=e.id
      WHERE e.type=ANY($1::text[]) AND e.archived_at IS NULL AND e.deleted_at IS NULL AND r.status='published' AND r.enabled
      ORDER BY r.published_at DESC,e.id LIMIT 5`,
        [managedTypes],
      ),
      db.query(
        "SELECT count(*)::int AS count FROM inquiries WHERE status='new'",
      ),
      db.query(`SELECT count(*) FILTER (WHERE status='ready')::int AS ready,
        count(*) FILTER (WHERE status='pending')::int AS pending,
        count(*) FILTER (WHERE status='ready' AND length(trim(alt))=0)::int AS missing_alt
      FROM media_assets WHERE deleted_at IS NULL`),
      db.query(`SELECT r.published_at,
        r.payload->'eventCta'->'enabled' AS event_enabled,
        jsonb_array_length(coalesce(r.payload->'socialLinks','[]'::jsonb)) AS social_links,
        jsonb_array_length(coalesce(r.payload->'footerContacts','[]'::jsonb)) AS footer_contacts
      FROM content_entries e JOIN content_revisions r ON r.entry_id=e.id
      WHERE e.type='site-settings' AND r.status='published' AND r.enabled LIMIT 1`),
      owner
        ? db.query(
            "SELECT status,count(*)::int AS count FROM outbox_jobs GROUP BY status",
          )
        : Promise.resolve({ rows: [] }),
    ]);
  return {
    counts: counts.rows,
    drafts: drafts.rows,
    recent: recent.rows,
    inquiries: inquiries.rows[0].count,
    media: media.rows[0],
    settings: settings.rows[0] || null,
    jobs: jobs.rows,
    updatedAt: new Date().toISOString(),
  };
}
