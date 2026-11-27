import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import {
  getDrizzle,
  schema,
  type Queryable,
} from "../../db/index.js";

export interface MediaAssetRecord {
  id: string;
  public_id: string;
  url: string | null;
  mime_type: string;
  bytes: number;
  width: number | null;
  height: number | null;
  name: string;
  alt: string;
  caption: string;
  uploader: string;
  status: string;
  created_at: Date;
  deleted_at: Date | null;
}

export interface PublicMediaSummary {
  url: string;
  alt: string;
  caption: string;
}

export interface MediaRepository {
  listActive(limit?: number): Promise<MediaAssetRecord[]>;
  listReadyPublicMedia(): Promise<PublicMediaSummary[]>;
  hasReadyAccessibleAssetWithAlt(url: string): Promise<boolean>;
  insertPending(input: {
    publicId: string;
    name: string;
    mimeType: string;
    bytes: number;
    alt: string;
    caption: string;
    uploader: string;
  }): Promise<MediaAssetRecord>;
  findActiveById(id: string): Promise<MediaAssetRecord | undefined>;
  findActiveForUpdate(id: string): Promise<MediaAssetRecord | undefined>;
  findForUpdate(id: string): Promise<MediaAssetRecord | undefined>;
  findUrlById(id: string): Promise<{ url: string | null } | undefined>;
  markReady(
    id: string,
    metadata: { url: string; bytes: number; width: number; height: number },
  ): Promise<MediaAssetRecord | undefined>;
  updateMetadata(
    id: string,
    input: { alt: string; caption: string },
  ): Promise<MediaAssetRecord>;
  markDeleted(id: string): Promise<void>;
}

const selectMediaColumns = {
  id: schema.mediaAssets.id,
  public_id: schema.mediaAssets.publicId,
  url: schema.mediaAssets.url,
  mime_type: schema.mediaAssets.mimeType,
  bytes: schema.mediaAssets.bytes,
  width: schema.mediaAssets.width,
  height: schema.mediaAssets.height,
  name: schema.mediaAssets.name,
  alt: schema.mediaAssets.alt,
  caption: schema.mediaAssets.caption,
  uploader: schema.mediaAssets.uploader,
  status: schema.mediaAssets.status,
  created_at: schema.mediaAssets.createdAt,
  deleted_at: schema.mediaAssets.deletedAt,
};

export function createDrizzleMediaRepository(
  session: Queryable,
): MediaRepository {
  const orm = getDrizzle(session);
  const { mediaAssets } = schema;

  return {
    async listActive(limit = 500) {
      return orm
        .select(selectMediaColumns)
        .from(mediaAssets)
        .where(isNull(mediaAssets.deletedAt))
        .orderBy(desc(mediaAssets.createdAt))
        .limit(limit);
    },

    async listReadyPublicMedia() {
      const rows = await orm
        .select({
          url: mediaAssets.url,
          alt: mediaAssets.alt,
          caption: mediaAssets.caption,
        })
        .from(mediaAssets)
        .where(
          and(eq(mediaAssets.status, "ready"), isNull(mediaAssets.deletedAt)),
        )
        .orderBy(asc(mediaAssets.id));
      return rows.filter((r): r is PublicMediaSummary => Boolean(r.url));
    },

    async hasReadyAccessibleAssetWithAlt(url) {
      const rows = await orm
        .select({ id: mediaAssets.id })
        .from(mediaAssets)
        .where(
          and(
            eq(mediaAssets.url, url),
            eq(mediaAssets.status, "ready"),
            isNull(mediaAssets.deletedAt),
            sql`length(trim(${mediaAssets.alt})) > 0`,
          ),
        )
        .for("share")
        .limit(1);
      return rows.length > 0;
    },

    async insertPending(input) {
      const [row] = await orm
        .insert(mediaAssets)
        .values({
          publicId: input.publicId,
          name: input.name,
          mimeType: input.mimeType,
          bytes: input.bytes,
          alt: input.alt,
          caption: input.caption,
          uploader: input.uploader,
        })
        .returning(selectMediaColumns);
      return row;
    },

    async findActiveById(id) {
      const [row] = await orm
        .select(selectMediaColumns)
        .from(mediaAssets)
        .where(and(eq(mediaAssets.id, id), isNull(mediaAssets.deletedAt)))
        .limit(1);
      return row;
    },

    async findActiveForUpdate(id) {
      const [row] = await orm
        .select(selectMediaColumns)
        .from(mediaAssets)
        .where(and(eq(mediaAssets.id, id), isNull(mediaAssets.deletedAt)))
        .for("update");
      return row;
    },

    async findForUpdate(id) {
      const [row] = await orm
        .select(selectMediaColumns)
        .from(mediaAssets)
        .where(eq(mediaAssets.id, id))
        .for("update");
      return row;
    },

    async findUrlById(id) {
      const [row] = await orm
        .select({ url: mediaAssets.url })
        .from(mediaAssets)
        .where(eq(mediaAssets.id, id))
        .limit(1);
      return row;
    },

    async markReady(id, metadata) {
      const [row] = await orm
        .update(mediaAssets)
        .set({
          status: "ready",
          url: metadata.url,
          bytes: metadata.bytes,
          width: metadata.width,
          height: metadata.height,
        })
        .where(and(eq(mediaAssets.id, id), isNull(mediaAssets.deletedAt)))
        .returning(selectMediaColumns);
      return row;
    },

    async updateMetadata(id, input) {
      const [row] = await orm
        .update(mediaAssets)
        .set({ alt: input.alt, caption: input.caption })
        .where(eq(mediaAssets.id, id))
        .returning(selectMediaColumns);
      return row;
    },

    async markDeleted(id) {
      await orm
        .update(mediaAssets)
        .set({ deletedAt: sql`now()`, status: "deleted" })
        .where(eq(mediaAssets.id, id));
    },
  };
}
