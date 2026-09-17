import {
  validateContent,
  publicPayload,
  singletonTypes,
  type ContentType,
} from "../../../packages/contracts/src/index.js";
import {
  audit,
  enqueue,
  HttpError,
  type Database,
  type Queryable,
} from "../../../packages/db/src/index.js";
export type Actor = { id: string; role: "owner" | "editor"; ipHash?: string };
export function requireOwner(actor: Actor) {
  if (actor.role !== "owner")
    throw new HttpError(403, "Owner permission required");
}
export function checkEdit(actor: Actor, type: string) {
  if (type === "site-settings") requireOwner(actor);
}
export async function published(db: Queryable, type?: string) {
  return (
    await db.query(
      "SELECT e.id,e.type,e.slug,r.id AS revision_id,r.version,r.payload,r.ordering AS \"order\",r.enabled FROM content_entries e JOIN content_revisions r ON r.entry_id=e.id AND r.status='published' WHERE ($1::text IS NULL OR e.type=$1) ORDER BY r.ordering,e.slug",
      [type || null],
    )
  ).rows;
}
export async function publicEntries(db: Queryable, type?: string) {
  return (await published(db, type))
    .filter((r) => r.enabled)
    .map((r) => ({ ...r, payload: publicPayload(r.type, r.payload) }));
}
export async function checkMedia(db: Queryable, payload: any) {
  const values: string[] = [];
  const visit = (v: any, key = "") => {
    if (
      typeof v === "string" &&
      ["logoUrl", "socialImageUrl", "photo", "cover"].includes(key)
    )
      values.push(v);
    else if (v && typeof v === "object")
      Object.entries(v).forEach(([k, x]) => visit(x, k));
  };
  visit(payload);
  for (const value of values) {
    if (!value) continue;
    if (
      [
        "/kcf-logo.png",
        "/kcf-social-card.png",
        "https://kcfkiit.in/kcf-logo.png",
        "https://kcfkiit.in/kcf-social-card.png",
      ].includes(value)
    )
      continue;
    const r = await db.query(
      "SELECT id FROM media_assets WHERE url=$1 AND status='ready' AND deleted_at IS NULL AND length(trim(alt))>0 FOR SHARE",
      [value],
    );
    if (!r.rows.length)
      throw new HttpError(422, "Select a completed media asset with alt text");
  }
}
export async function saveContent(
  db: Database,
  actor: Actor,
  input: any,
  id?: string,
) {
  return db.transaction(async (c) => {
    let entry: any;
    if (id) {
      entry = (
        await c.query("SELECT * FROM content_entries WHERE id=$1 FOR UPDATE", [
          id,
        ])
      ).rows[0];
      if (!entry) throw new HttpError(404, "Content not found");
      if (entry.version !== input.expectedVersion)
        throw new HttpError(409, "Content changed; reload before saving");
    }
    const type = (entry?.type || input.type) as ContentType;
    checkEdit(actor, type);
    const payload = validateContent(type, input.payload);
    if (singletonTypes.has(type) && !input.enabled)
      throw new HttpError(
        422,
        "Required settings must remain enabled; use section-specific controls",
      );
    if (type === "page" && (entry?.slug || input.slug) !== (payload as any).id)
      throw new HttpError(422, "Page slug must match its fixed ID");
    if (!id) {
      if (singletonTypes.has(type)) {
        await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [type]);
        if (
          (
            await c.query("SELECT id FROM content_entries WHERE type=$1", [
              type,
            ])
          ).rows.length
        )
          throw new HttpError(409, "This content type already exists");
      }
      entry = (
        await c.query(
          "INSERT INTO content_entries(type,slug) VALUES($1,$2) RETURNING *",
          [type, input.slug],
        )
      ).rows[0];
    }
    const version = id ? entry.version + 1 : 1;
    await c.query("UPDATE content_entries SET version=$2 WHERE id=$1", [
      entry.id,
      version,
    ]);
    const revision = (
      await c.query(
        "INSERT INTO content_revisions(entry_id,version,payload,ordering,enabled,status,author) VALUES($1,$2,$3,$4,$5,'draft',$6) RETURNING *",
        [
          entry.id,
          version,
          JSON.stringify(payload),
          input.order,
          input.enabled,
          actor.id,
        ],
      )
    ).rows[0];
    await audit(
      c,
      actor.id,
      "save-draft",
      entry.id,
      null,
      { revisionId: revision.id, version },
      actor.ipHash,
    );
    return { ...entry, version, revision };
  });
}
export async function publishContent(
  db: Database,
  actor: Actor,
  id: string,
  input: any,
  action: "publish" | "unpublish" | "rollback" = "publish",
) {
  return db.transaction(async (c) => {
    const entry = (
      await c.query("SELECT * FROM content_entries WHERE id=$1 FOR UPDATE", [
        id,
      ])
    ).rows[0];
    if (!entry) throw new HttpError(404, "Content not found");
    checkEdit(actor, entry.type);
    if (action === "rollback") requireOwner(actor);
    if (entry.version !== input.expectedVersion)
      throw new HttpError(409, "Content changed; reload before publishing");
    const old = (
      await c.query(
        "SELECT * FROM content_revisions WHERE entry_id=$1 AND status='published'",
        [id],
      )
    ).rows[0];
    const revision = (
      await c.query(
        "SELECT * FROM content_revisions WHERE entry_id=$1 AND ($2::uuid IS NULL OR id=$2) ORDER BY version DESC LIMIT 1",
        [id, input.revisionId || null],
      )
    ).rows[0];
    if (!revision) throw new HttpError(404, "Revision not found");
    if (action !== "unpublish") {
      validateContent(entry.type, revision.payload);
      await checkMedia(c, revision.payload);
    }
    if (
      action === "unpublish" &&
      [
        "site-settings",
        "home",
        "case-page",
        "member-page",
        "connect-page",
        "ticker-config",
      ].includes(entry.type)
    )
      throw new HttpError(
        422,
        "Required singleton content cannot be unpublished; use its enable controls",
      );
    if (
      entry.type === "page" &&
      entry.slug === "home" &&
      (action === "unpublish" || !revision.enabled || !revision.payload.enabled)
    )
      throw new HttpError(422, "The home route must stay enabled");
    await c.query(
      "UPDATE content_revisions SET status='archived' WHERE entry_id=$1 AND status='published'",
      [id],
    );
    const version = entry.version + 1;
    if (action !== "unpublish")
      await c.query(
        "INSERT INTO content_revisions(entry_id,version,payload,ordering,enabled,status,author,published_at) VALUES($1,$2,$3,$4,$5,'published',$6,now())",
        [
          id,
          version,
          JSON.stringify(revision.payload),
          revision.ordering,
          revision.enabled,
          actor.id,
        ],
      );
    await c.query("UPDATE content_entries SET version=$2 WHERE id=$1", [
      id,
      version,
    ]);
    await audit(
      c,
      actor.id,
      action,
      id,
      old?.payload || null,
      action === "unpublish" ? null : revision.payload,
      actor.ipHash,
    );
    // Every build embeds a public fallback snapshot; refresh it on any publication.
    await enqueue(c, "deploy", {});
    return { id, version };
  });
}
export async function mediaReferences(db: Queryable, url: string) {
  return (
    await db.query(
      "SELECT DISTINCT e.id,e.type,e.slug FROM content_entries e JOIN content_revisions r ON r.entry_id=e.id WHERE r.payload::text LIKE $1",
      ["%" + url.replace(/[\\%_]/g, "\\$&") + "%"],
    )
  ).rows;
}
