UPDATE "content_revisions" AS r
SET "payload" =
  (r."payload" - 'linkedinUrl' - 'instagramUrl') ||
  jsonb_build_object(
    'socialLinks',
    jsonb_build_array(
      jsonb_build_object('name', 'LinkedIn', 'url', r."payload"->>'linkedinUrl'),
      jsonb_build_object('name', 'Instagram', 'url', r."payload"->>'instagramUrl')
    )
  )
FROM "content_entries" AS e
WHERE r."entry_id" = e."id"
  AND e."type" = 'site-settings'
  AND r."payload" ? 'linkedinUrl'
  AND r."payload" ? 'instagramUrl';
