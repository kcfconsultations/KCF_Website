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
import {
  getDrizzle,
  schema,
  type Queryable,
} from "../../db/index.js";

export interface DashboardTypeCount {
  type: string;
  count: number;
  drafts: number;
  published: number;
}

export interface DashboardDraftItem {
  id: string;
  type: string;
  slug: string;
  created_at: Date;
  title: string;
}

export interface DashboardPublishedItem {
  id: string;
  type: string;
  slug: string;
  published_at: Date | null;
  title: string;
}

export interface DashboardMediaSummary {
  ready: number;
  pending: number;
  missing_alt: number;
}

export interface DashboardSiteSettingsSummary {
  published_at: Date | null;
  event_enabled: unknown;
  social_links: number;
  footer_contacts: number;
}

export interface DashboardJobStatusCount {
  status: string;
  count: number;
}

export interface DashboardRepository {
  countContentByType(managedTypes: string[]): Promise<DashboardTypeCount[]>;
  listRecentDrafts(managedTypes: string[]): Promise<DashboardDraftItem[]>;
  listRecentPublished(
    managedTypes: string[],
  ): Promise<DashboardPublishedItem[]>;
  countNewInquiries(): Promise<number>;
  getMediaSummary(): Promise<DashboardMediaSummary>;
  getPublishedSiteSettingsSummary(): Promise<DashboardSiteSettingsSummary | null>;
  countJobsByStatus(): Promise<DashboardJobStatusCount[]>;
}

export function createDrizzleDashboardRepository(
  session: Queryable,
): DashboardRepository {
  const orm = getDrizzle(session);
  const { contentEntries, contentRevisions, inquiries, mediaAssets, outboxJobs } =
    schema;

  function latestVersionsSubquery(alias: string) {
    return orm
      .select({
        entryId: contentRevisions.entryId,
        maxVersion: sql<number>`max(${contentRevisions.version})`.as(
          "max_version",
        ),
      })
      .from(contentRevisions)
      .groupBy(contentRevisions.entryId)
      .as(alias);
  }

  return {
    async countContentByType(managedTypes) {
      const latestVersions = latestVersionsSubquery("latest_versions");
      const latestRev = aliasedTable(contentRevisions, "latest_rev");

      return orm
        .select({
          type: contentEntries.type,
          count: sql<number>`count(*)::int`,
          drafts: sql<number>`count(*) filter (where ${latestRev.status} = 'draft')::int`,
          published: sql<number>`count(*) filter (where exists (
            select 1 from content_revisions p
            where p.entry_id = ${contentEntries.id} and p.status = 'published' and p.enabled
          ))::int`,
        })
        .from(contentEntries)
        .leftJoin(
          latestVersions,
          eq(latestVersions.entryId, contentEntries.id),
        )
        .leftJoin(
          latestRev,
          and(
            eq(latestRev.entryId, latestVersions.entryId),
            eq(latestRev.version, latestVersions.maxVersion),
          ),
        )
        .where(
          and(
            inArray(contentEntries.type, managedTypes),
            isNull(contentEntries.archivedAt),
            isNull(contentEntries.deletedAt),
          ),
        )
        .groupBy(contentEntries.type);
    },

    async listRecentDrafts(managedTypes) {
      const latestVersions = latestVersionsSubquery("latest_draft_versions");

      return orm
        .select({
          id: contentEntries.id,
          type: contentEntries.type,
          slug: contentEntries.slug,
          created_at: contentRevisions.createdAt,
          title: sql<string>`coalesce(${contentRevisions.payload}->>'name', ${contentRevisions.payload}->>'title', ${contentRevisions.payload}->>'label', ${contentEntries.slug})`,
        })
        .from(contentEntries)
        .innerJoin(
          latestVersions,
          eq(latestVersions.entryId, contentEntries.id),
        )
        .innerJoin(
          contentRevisions,
          and(
            eq(contentRevisions.entryId, latestVersions.entryId),
            eq(contentRevisions.version, latestVersions.maxVersion),
          ),
        )
        .where(
          and(
            inArray(contentEntries.type, managedTypes),
            isNull(contentEntries.archivedAt),
            isNull(contentEntries.deletedAt),
            eq(contentRevisions.status, "draft"),
          ),
        )
        .orderBy(desc(contentRevisions.createdAt), asc(contentEntries.id))
        .limit(5);
    },

    async listRecentPublished(managedTypes) {
      return orm
        .select({
          id: contentEntries.id,
          type: contentEntries.type,
          slug: contentEntries.slug,
          published_at: contentRevisions.publishedAt,
          title: sql<string>`coalesce(${contentRevisions.payload}->>'name', ${contentRevisions.payload}->>'title', ${contentRevisions.payload}->>'label', ${contentEntries.slug})`,
        })
        .from(contentEntries)
        .innerJoin(
          contentRevisions,
          eq(contentRevisions.entryId, contentEntries.id),
        )
        .where(
          and(
            inArray(contentEntries.type, managedTypes),
            isNull(contentEntries.archivedAt),
            isNull(contentEntries.deletedAt),
            eq(contentRevisions.status, "published"),
            eq(contentRevisions.enabled, true),
          ),
        )
        .orderBy(desc(contentRevisions.publishedAt), asc(contentEntries.id))
        .limit(5);
    },

    async countNewInquiries() {
      const [row] = await orm
        .select({ count: sql<number>`count(*)::int` })
        .from(inquiries)
        .where(eq(inquiries.status, "new"));
      return row?.count ?? 0;
    },

    async getMediaSummary() {
      const [row] = await orm
        .select({
          ready: sql<number>`count(*) filter (where ${mediaAssets.status} = 'ready')::int`,
          pending: sql<number>`count(*) filter (where ${mediaAssets.status} = 'pending')::int`,
          missing_alt: sql<number>`count(*) filter (where ${mediaAssets.status} = 'ready' and length(trim(${mediaAssets.alt})) = 0)::int`,
        })
        .from(mediaAssets)
        .where(isNull(mediaAssets.deletedAt));
      return row ?? { ready: 0, pending: 0, missing_alt: 0 };
    },

    async getPublishedSiteSettingsSummary() {
      const [row] = await orm
        .select({
          published_at: contentRevisions.publishedAt,
          event_enabled: sql<unknown>`${contentRevisions.payload}->'eventCta'->'enabled'`,
          social_links: sql<number>`jsonb_array_length(coalesce(${contentRevisions.payload}->'socialLinks', '[]'::jsonb))`,
          footer_contacts: sql<number>`jsonb_array_length(coalesce(${contentRevisions.payload}->'footerContacts', '[]'::jsonb))`,
        })
        .from(contentEntries)
        .innerJoin(
          contentRevisions,
          eq(contentRevisions.entryId, contentEntries.id),
        )
        .where(
          and(
            eq(contentEntries.type, "site-settings"),
            eq(contentRevisions.status, "published"),
            eq(contentRevisions.enabled, true),
          ),
        )
        .limit(1);
      return row ?? null;
    },

    async countJobsByStatus() {
      return orm
        .select({
          status: outboxJobs.status,
          count: sql<number>`count(*)::int`,
        })
        .from(outboxJobs)
        .groupBy(outboxJobs.status);
    },
  };
}
