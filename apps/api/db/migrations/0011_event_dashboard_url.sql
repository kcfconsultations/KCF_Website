UPDATE "content_revisions" AS r
SET "payload" = jsonb_set(
  r."payload",
  '{eventCta,dashboardUrl}',
  '""'::jsonb,
  true
)
FROM "content_entries" AS e
WHERE r."entry_id" = e."id"
  AND e."type" = 'site-settings'
  AND r."payload" ? 'eventCta'
  AND NOT (r."payload"->'eventCta' ? 'dashboardUrl');
