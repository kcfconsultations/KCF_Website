UPDATE "content_revisions" AS r
SET "payload" =
  (r."payload" - 'footerTagline') ||
  jsonb_build_object(
    'footerTag',
    r."payload"->>'footerTagline',
    'footerContacts',
    jsonb_build_array(
      jsonb_build_object(
        'label', 'Email',
        'text', r."payload"->>'email',
        'url', ''
      ),
      jsonb_build_object(
        'label', 'Contact',
        'text', 'Direct contact',
        'url', '/connect'
      )
    )
  )
FROM "content_entries" AS e
WHERE r."entry_id" = e."id"
  AND e."type" = 'site-settings'
  AND r."payload" ? 'footerTagline';
