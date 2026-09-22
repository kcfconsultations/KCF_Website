import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  uuid,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  role: text().notNull().default("editor"),
  disabled: boolean().notNull().default(false),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp().notNull().defaultNow(),
});
export const session = pgTable(
  "session",
  {
    id: text().primaryKey(),
    expiresAt: timestamp().notNull(),
    token: text().notNull().unique(),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow(),
    ipAddress: text(),
    userAgent: text(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);
export const account = pgTable(
  "account",
  {
    id: text().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp(),
    refreshTokenExpiresAt: timestamp(),
    scope: text(),
    password: text(),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow(),
  },
  (t) => [
    index("account_user_idx").on(t.userId),
    uniqueIndex("account_provider_unique").on(t.providerId, t.accountId),
  ],
);
export const verification = pgTable(
  "verification",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp().notNull(),
    createdAt: timestamp().defaultNow(),
    updatedAt: timestamp().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);
export const adminInvites = pgTable("admin_invites", {
  id: uuid().defaultRandom().primaryKey(),
  email: text().notNull().unique(),
  role: text().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  inviter: text(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
export const contentEntries = pgTable(
  "content_entries",
  {
    id: uuid().defaultRandom().primaryKey(),
    type: text().notNull(),
    slug: text().notNull(),
    version: integer().notNull().default(1),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("content_slug_unique").on(t.type, t.slug)],
);
export const contentRevisions = pgTable(
  "content_revisions",
  {
    id: uuid().defaultRandom().primaryKey(),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => contentEntries.id, { onDelete: "cascade" }),
    version: integer().notNull(),
    schemaVersion: integer("schema_version").notNull().default(1),
    payload: jsonb().notNull(),
    ordering: integer().notNull().default(0),
    enabled: boolean().notNull().default(true),
    status: text().notNull(),
    author: text(),
    authorEmail: text("author_email"),
    publisher: text(),
    publisherEmail: text("publisher_email"),
    actor: text(),
    actorEmail: text("actor_email"),
    action: text().notNull().default("save-draft"),
    sourceRevisionId: uuid("source_revision_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("one_published_revision")
      .on(t.entryId)
      .where(sql`${t.status} = 'published'`),
    uniqueIndex("entry_version_unique").on(t.entryId, t.version),
    index("revision_entry_idx").on(t.entryId),
  ],
);
export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid().defaultRandom().primaryKey(),
    publicId: text("public_id").notNull().unique(),
    url: text(),
    mimeType: text("mime_type").notNull(),
    bytes: integer().notNull(),
    width: integer(),
    height: integer(),
    name: text().notNull(),
    alt: text().notNull(),
    caption: text().notNull().default(""),
    uploader: text().notNull(),
    status: text().notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [index("media_url_idx").on(t.url)],
);
export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid().defaultRandom().primaryKey(),
    requestId: uuid("request_id").notNull().unique(),
    name: text().notNull(),
    email: text().notNull(),
    organization: text().notNull(),
    audience: text().notNull(),
    message: text().notNull(),
    consent: boolean().notNull(),
    source: text().notNull(),
    status: text().notNull().default("new"),
    ipHash: text("ip_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("inquiry_created_idx").on(t.createdAt),
    index("inquiry_status_idx").on(t.status),
  ],
);
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid().defaultRandom().primaryKey(),
    actor: text().notNull(),
    action: text().notNull(),
    resource: text().notNull(),
    before: jsonb(),
    after: jsonb(),
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);
export const outboxJobs = pgTable(
  "outbox_jobs",
  {
    id: uuid().defaultRandom().primaryKey(),
    type: text().notNull(),
    payload: jsonb().notNull(),
    status: text().notNull().default("pending"),
    attempts: integer().notNull().default(0),
    availableAt: timestamp("available_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("outbox_ready_idx").on(t.status, t.availableAt),
    index("outbox_lease_idx").on(t.status, t.lockedAt),
  ],
);
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text().primaryKey(),
    count: integer().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("rate_limit_expiry_idx").on(t.expiresAt)],
);
