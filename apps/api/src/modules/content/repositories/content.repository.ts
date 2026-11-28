import {
  aliasedTable,
  and,
  asc,
  desc,
  eq,
  inArray,
  isNull,
  sql,
} from "drizzle-orm";
import type { ContentType } from "@kcf/contracts";
import {
  getDrizzle,
  schema,
  type Queryable,
} from "../../../db/index.js";

export interface ContentEntryRecord {
  id: string;
  type: string;
  slug: string;
  version: number;
  archived_at: Date | null;
  deleted_at: Date | null;
  created_at: Date;
}

export interface ContentRevisionRecord {
  id: string;
  entry_id: string;
  version: number;
  schema_version: number;
  payload: any;
  ordering: number;
  enabled: boolean;
  status: string;
  author: string | null;
  author_email: string | null;
  publisher: string | null;
  publisher_email: string | null;
  actor: string | null;
  actor_email: string | null;
  action: string;
  source_revision_id: string | null;
  created_at: Date;
  published_at: Date | null;
}

export interface PublishedContentRecord {
  id: string;
  type: ContentType;
  slug: string;
  revision_id: string;
  version: number;
  payload: any;
  order: number;
  enabled: boolean;
}

export interface AdminContentListItem extends ContentEntryRecord {
  payload: any;
  order: number | null;
  enabled: boolean | null;
  status: string | null;
  revision_id: string | null;
}

export interface ContentHistoryRecord extends ContentRevisionRecord {
  source_version: number | null;
}

export interface ContentMediaReference {
  id: string;
  type: string;
  slug: string;
}

export interface ContentRepository {
  findActorEmail(userId: string): Promise<string | null>;
  listPublished(type?: string): Promise<PublishedContentRecord[]>;
  getPublishedSingleton<T = any>(type: ContentType): Promise<T | undefined>;
  listAdminEntries(
    includeDeleted: boolean,
    types?: string[],
  ): Promise<AdminContentListItem[]>;
  findAdminEntryById(id: string): Promise<AdminContentListItem | undefined>;
  findEntryTypeById(id: string): Promise<string | undefined>;
  findEntryDeletedState(
    id: string,
  ): Promise<{ deleted_at: Date | null } | undefined>;
  findActiveFicMember(
    excludeId?: string,
  ): Promise<{ id: string; slug: string } | undefined>;
  findEntryForUpdate(id: string): Promise<ContentEntryRecord | undefined>;
  acquireSingletonLock(type: string): Promise<void>;
  entryExistsByType(type: string): Promise<boolean>;
  insertEntry(type: string, slug: string): Promise<ContentEntryRecord>;
  updateEntryVersion(id: string, version: number): Promise<void>;
  insertDraftRevision(input: {
    entryId: string;
    version: number;
    payload: unknown;
    order: number;
    enabled: boolean;
    actorId: string;
    actorEmail: string | null;
  }): Promise<ContentRevisionRecord>;
  findPublishedRevision(
    entryId: string,
  ): Promise<ContentRevisionRecord | undefined>;
  findTargetRevision(
    entryId: string,
    revisionId?: string,
  ): Promise<ContentRevisionRecord | undefined>;
  archivePublishedRevisions(entryId: string): Promise<void>;
  insertLifecycleRevision(input: {
    entryId: string;
    version: number;
    payload: unknown;
    ordering: number;
    enabled: boolean;
    status: "published" | "unpublished";
    author: string | null;
    authorEmail: string | null;
    publisher: string | null;
    publisherEmail: string | null;
    actor: string;
    actorEmail: string | null;
    action: "publish" | "unpublish" | "rollback";
    sourceRevisionId: string;
  }): Promise<void>;
  listRevisionsWithAttribution(
    entryId: string,
  ): Promise<ContentHistoryRecord[]>;
  updateEntryLifecycle(
    id: string,
    version: number,
    action: "archive" | "unarchive" | "delete" | "restore",
  ): Promise<ContentEntryRecord>;
  deleteEntryPermanently(id: string): Promise<void>;
  findMediaReferences(url: string): Promise<ContentMediaReference[]>;
}

const selectEntryColumns = {
  id: schema.contentEntries.id,
  type: schema.contentEntries.type,
  slug: schema.contentEntries.slug,
  version: schema.contentEntries.version,
  archived_at: schema.contentEntries.archivedAt,
  deleted_at: schema.contentEntries.deletedAt,
  created_at: schema.contentEntries.createdAt,
};

const selectRevisionColumns = {
  id: schema.contentRevisions.id,
  entry_id: schema.contentRevisions.entryId,
  version: schema.contentRevisions.version,
  schema_version: schema.contentRevisions.schemaVersion,
  payload: schema.contentRevisions.payload,
  ordering: schema.contentRevisions.ordering,
  enabled: schema.contentRevisions.enabled,
  status: schema.contentRevisions.status,
  author: schema.contentRevisions.author,
  author_email: schema.contentRevisions.authorEmail,
  publisher: schema.contentRevisions.publisher,
  publisher_email: schema.contentRevisions.publisherEmail,
  actor: schema.contentRevisions.actor,
  actor_email: schema.contentRevisions.actorEmail,
  action: schema.contentRevisions.action,
  source_revision_id: schema.contentRevisions.sourceRevisionId,
  created_at: schema.contentRevisions.createdAt,
  published_at: schema.contentRevisions.publishedAt,
};

export function createDrizzleContentRepository(
  session: Queryable,
): ContentRepository {
  const orm = getDrizzle(session);
  const { contentEntries, contentRevisions, user } = schema;

  async function listPublished(type?: string): Promise<PublishedContentRecord[]> {
    const conditions = [isNull(contentEntries.deletedAt)];
    if (type) conditions.push(eq(contentEntries.type, type));

    const rows = await orm
      .select({
        id: contentEntries.id,
        type: contentEntries.type,
        slug: contentEntries.slug,
        revision_id: contentRevisions.id,
        version: contentRevisions.version,
        payload: contentRevisions.payload,
        order: contentRevisions.ordering,
        enabled: contentRevisions.enabled,
      })
      .from(contentEntries)
      .innerJoin(
        contentRevisions,
        and(
          eq(contentRevisions.entryId, contentEntries.id),
          eq(contentRevisions.status, "published"),
        ),
      )
      .where(and(...conditions))
      .orderBy(asc(contentRevisions.ordering), asc(contentEntries.slug));

    return rows as PublishedContentRecord[];
  }

  return {
    async findActorEmail(userId) {
      const [row] = await orm
        .select({ email: user.email })
        .from(user)
        .where(eq(user.id, userId))
        .limit(1);
      return row?.email ?? null;
    },

    listPublished,

    async getPublishedSingleton<T = any>(type: ContentType) {
      const rows = await listPublished(type);
      return rows[0]?.payload as T | undefined;
    },

    async listAdminEntries(includeDeleted, types) {
      const latestVersions = orm
        .select({
          entryId: contentRevisions.entryId,
          maxVersion: sql<number>`max(${contentRevisions.version})`.as(
            "max_version",
          ),
        })
        .from(contentRevisions)
        .groupBy(contentRevisions.entryId)
        .as("latest_versions");

      const conditions = [];
      if (!includeDeleted) conditions.push(isNull(contentEntries.deletedAt));
      if (types && types.length > 0)
        conditions.push(inArray(contentEntries.type, types));

      const rows = await orm
        .select({
          ...selectEntryColumns,
          payload: contentRevisions.payload,
          order: contentRevisions.ordering,
          enabled: contentRevisions.enabled,
          status: contentRevisions.status,
          revision_id: contentRevisions.id,
        })
        .from(contentEntries)
        .leftJoin(
          latestVersions,
          eq(latestVersions.entryId, contentEntries.id),
        )
        .leftJoin(
          contentRevisions,
          and(
            eq(contentRevisions.entryId, latestVersions.entryId),
            eq(contentRevisions.version, latestVersions.maxVersion),
          ),
        )
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(
          asc(contentEntries.type),
          asc(contentRevisions.ordering),
          asc(contentEntries.slug),
        );
      return rows;
    },

    async findAdminEntryById(id) {
      const latestVersions = orm
        .select({
          entryId: contentRevisions.entryId,
          maxVersion: sql<number>`max(${contentRevisions.version})`.as(
            "max_version",
          ),
        })
        .from(contentRevisions)
        .where(eq(contentRevisions.entryId, id))
        .groupBy(contentRevisions.entryId)
        .as("latest_versions");

      const [row] = await orm
        .select({
          ...selectEntryColumns,
          payload: contentRevisions.payload,
          order: contentRevisions.ordering,
          enabled: contentRevisions.enabled,
          status: contentRevisions.status,
          revision_id: contentRevisions.id,
        })
        .from(contentEntries)
        .leftJoin(
          latestVersions,
          eq(latestVersions.entryId, contentEntries.id),
        )
        .leftJoin(
          contentRevisions,
          and(
            eq(contentRevisions.entryId, latestVersions.entryId),
            eq(contentRevisions.version, latestVersions.maxVersion),
          ),
        )
        .where(eq(contentEntries.id, id))
        .limit(1);
      return row;
    },

    async findEntryTypeById(id) {
      const [row] = await orm
        .select({ type: contentEntries.type })
        .from(contentEntries)
        .where(eq(contentEntries.id, id))
        .limit(1);
      return row?.type;
    },

    async findEntryDeletedState(id) {
      const [row] = await orm
        .select({ deleted_at: contentEntries.deletedAt })
        .from(contentEntries)
        .where(eq(contentEntries.id, id))
        .limit(1);
      return row;
    },

    async findActiveFicMember(excludeId) {
      const result = await orm.execute(sql`
        SELECT e.id, e.slug
        FROM content_entries e
        JOIN content_revisions r ON r.entry_id = e.id AND r.version = e.version
        WHERE e.type = 'member'
          AND e.deleted_at IS NULL
          AND (r.payload->>'memberType') = 'fic'
          ${excludeId ? sql`AND e.id != ${excludeId}` : sql``}
        LIMIT 1
      `);
      const row = result.rows[0];
      return row ? (row as { id: string; slug: string }) : undefined;
    },

    async findEntryForUpdate(id) {
      const [row] = await orm
        .select(selectEntryColumns)
        .from(contentEntries)
        .where(eq(contentEntries.id, id))
        .for("update");
      return row;
    },

    async acquireSingletonLock(type) {
      await session.query("SELECT pg_advisory_xact_lock(hashtext($1))", [type]);
    },

    async entryExistsByType(type) {
      const rows = await orm
        .select({ id: contentEntries.id })
        .from(contentEntries)
        .where(eq(contentEntries.type, type))
        .limit(1);
      return rows.length > 0;
    },

    async insertEntry(type, slug) {
      const [row] = await orm
        .insert(contentEntries)
        .values({ type, slug })
        .returning(selectEntryColumns);
      return row;
    },

    async updateEntryVersion(id, version) {
      await orm
        .update(contentEntries)
        .set({ version })
        .where(eq(contentEntries.id, id));
    },

    async insertDraftRevision(input) {
      const [row] = await orm
        .insert(contentRevisions)
        .values({
          entryId: input.entryId,
          version: input.version,
          payload: input.payload,
          ordering: input.order,
          enabled: input.enabled,
          status: "draft",
          author: input.actorId,
          authorEmail: input.actorEmail,
          actor: input.actorId,
          actorEmail: input.actorEmail,
          action: "save-draft",
        })
        .returning(selectRevisionColumns);
      return row;
    },

    async findPublishedRevision(entryId) {
      const [row] = await orm
        .select(selectRevisionColumns)
        .from(contentRevisions)
        .where(
          and(
            eq(contentRevisions.entryId, entryId),
            eq(contentRevisions.status, "published"),
          ),
        )
        .limit(1);
      return row;
    },

    async findTargetRevision(entryId, revisionId) {
      const conditions = [eq(contentRevisions.entryId, entryId)];
      if (revisionId) conditions.push(eq(contentRevisions.id, revisionId));
      const [row] = await orm
        .select(selectRevisionColumns)
        .from(contentRevisions)
        .where(and(...conditions))
        .orderBy(desc(contentRevisions.version))
        .limit(1);
      return row;
    },

    async archivePublishedRevisions(entryId) {
      await orm
        .update(contentRevisions)
        .set({ status: "archived" })
        .where(
          and(
            eq(contentRevisions.entryId, entryId),
            eq(contentRevisions.status, "published"),
          ),
        );
    },

    async insertLifecycleRevision(input) {
      await orm.insert(contentRevisions).values({
        entryId: input.entryId,
        version: input.version,
        payload: input.payload,
        ordering: input.ordering,
        enabled: input.enabled,
        status: input.status,
        author: input.author,
        authorEmail: input.authorEmail,
        publisher: input.publisher,
        publisherEmail: input.publisherEmail,
        actor: input.actor,
        actorEmail: input.actorEmail,
        action: input.action,
        sourceRevisionId: input.sourceRevisionId,
        publishedAt: input.status === "published" ? sql`now()` : null,
      });
    },

    async listRevisionsWithAttribution(entryId) {
      const writer = aliasedTable(user, "writer");
      const publisherUser = aliasedTable(user, "publisher_user");
      const actorUser = aliasedTable(user, "actor_user");
      const source = aliasedTable(contentRevisions, "source");

      return orm
        .select({
          id: contentRevisions.id,
          entry_id: contentRevisions.entryId,
          version: contentRevisions.version,
          schema_version: contentRevisions.schemaVersion,
          payload: contentRevisions.payload,
          ordering: contentRevisions.ordering,
          enabled: contentRevisions.enabled,
          status: contentRevisions.status,
          author: contentRevisions.author,
          author_email: sql<string | null>`coalesce(${contentRevisions.authorEmail}, ${writer.email})`,
          publisher: contentRevisions.publisher,
          publisher_email: sql<string | null>`coalesce(${contentRevisions.publisherEmail}, ${publisherUser.email})`,
          actor: contentRevisions.actor,
          actor_email: sql<string | null>`coalesce(${contentRevisions.actorEmail}, ${actorUser.email})`,
          action: contentRevisions.action,
          source_revision_id: contentRevisions.sourceRevisionId,
          created_at: contentRevisions.createdAt,
          published_at: contentRevisions.publishedAt,
          source_version: source.version,
        })
        .from(contentRevisions)
        .leftJoin(writer, eq(writer.id, contentRevisions.author))
        .leftJoin(publisherUser, eq(publisherUser.id, contentRevisions.publisher))
        .leftJoin(actorUser, eq(actorUser.id, contentRevisions.actor))
        .leftJoin(source, eq(source.id, contentRevisions.sourceRevisionId))
        .where(eq(contentRevisions.entryId, entryId))
        .orderBy(desc(contentRevisions.version));
    },

    async updateEntryLifecycle(id, version, action) {
      const updates: Record<string, unknown> = { version };
      if (action === "archive") updates.archivedAt = sql`now()`;
      else if (action === "unarchive") updates.archivedAt = null;
      else if (action === "delete") updates.deletedAt = sql`now()`;
      else if (action === "restore") {
        updates.deletedAt = null;
        updates.archivedAt = null;
      }

      const [row] = await orm
        .update(contentEntries)
        .set(updates)
        .where(eq(contentEntries.id, id))
        .returning(selectEntryColumns);
      return row;
    },

    async deleteEntryPermanently(id) {
      await orm.delete(contentEntries).where(eq(contentEntries.id, id));
    },

    async findMediaReferences(url) {
      const pattern = "%" + url.replace(/[\\%_]/g, "\\$&") + "%";
      return orm
        .selectDistinct({
          id: contentEntries.id,
          type: contentEntries.type,
          slug: contentEntries.slug,
        })
        .from(contentEntries)
        .innerJoin(
          contentRevisions,
          eq(contentRevisions.entryId, contentEntries.id),
        )
        .where(sql`${contentRevisions.payload}::text LIKE ${pattern}`);
    },
  };
}
