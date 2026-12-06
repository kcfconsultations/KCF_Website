import {
  pgEnum,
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
export const user = pgTable(
  "user",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    email: text().notNull().unique(),
    emailVerified: boolean().notNull().default(false),
    image: text(),
    role: text().notNull().default("editor"),
    disabled: boolean().notNull().default(false),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("user_singleton_office_unique")
      .on(t.role)
      .where(sql`${t.role} = 'office'`),
  ],
);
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
export const adminInvites = pgTable(
  "admin_invites",
  {
    id: uuid().defaultRandom().primaryKey(),
    email: text().notNull().unique(),
    role: text().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    inviter: text(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("admin_invites_singleton_office_unique")
      .on(t.role)
      .where(sql`${t.role} = 'office' AND ${t.acceptedAt} IS NULL`),
  ],
);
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
export const tasks = pgTable(
  "tasks",
  {
    id: uuid().defaultRandom().primaryKey(),
    title: text().notNull(),
    description: text().notNull(),
    deadline: timestamp("deadline", { withTimezone: true }).notNull(),
    maxPoints: integer("max_points").notNull(),
    autoAwardPoints: boolean("auto_award_points").notNull().default(false),
    priority: text().notNull().default("medium"),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("tasks_deadline_idx").on(t.deadline),
    index("tasks_creator_created_idx").on(t.createdBy, t.createdAt),
  ],
);
export const taskAssignments = pgTable(
  "task_assignments",
  {
    id: uuid().defaultRandom().primaryKey(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    assigneeId: text("assignee_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: text().notNull().default("assigned"),
    submissionNote: text("submission_note").notNull().default(""),
    submissionLinks: jsonb("submission_links").notNull().default([]),
    firstSubmittedAt: timestamp("first_submitted_at", { withTimezone: true }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    isLate: boolean("is_late").notNull().default(false),
    lateDelaySeconds: integer("late_delay_seconds").notNull().default(0),
    lateFallback: boolean("late_fallback").notNull().default(false),
    awardedPoints: integer("awarded_points"),
    evaluatedBy: text("evaluated_by").references(() => user.id, {
      onDelete: "set null",
    }),
    evaluatedAt: timestamp("evaluated_at", { withTimezone: true }),
    evaluationFeedback: text("evaluation_feedback").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("task_assignment_unique").on(t.taskId, t.assigneeId),
    index("task_assignment_assignee_status_idx").on(t.assigneeId, t.status),
    index("task_assignment_status_submitted_idx").on(t.status, t.submittedAt),
    index("task_assignment_first_submitted_idx").on(t.firstSubmittedAt),
  ],
);
export const pointLedger = pgTable(
  "point_ledger",
  {
    id: uuid().defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    assignmentId: uuid("assignment_id").references(() => taskAssignments.id, {
      onDelete: "set null",
    }),
    points: integer().notNull(),
    periodMonth: text("period_month").notNull(),
    sourceType: text("source_type").notNull(),
    actorId: text("actor_id"),
    note: text().notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("point_ledger_assignment_unique")
      .on(t.assignmentId)
      .where(sql`${t.assignmentId} IS NOT NULL`),
    index("point_ledger_user_month_idx").on(t.userId, t.periodMonth),
    index("point_ledger_month_idx").on(t.periodMonth),
  ],
);

export const eventDomainEnum = pgEnum("event_domain", [
  "Marketing & Ops",
  "Public & Corporate Relation",
  "Project & R&D",
  "Tech & Creative",
  "Event Management",
]);

export const eventCampaigns = pgTable("event_campaigns", {
  id: uuid().defaultRandom().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  registrationOpen: boolean("registration_open").notNull().default(true),
  formSchema: jsonb("form_schema").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const eventRegistrations = pgTable(
  "event_registrations",
  {
    id: uuid().defaultRandom().primaryKey(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => eventCampaigns.id, { onDelete: "cascade" }),
    requestId: uuid("request_id").notNull().unique(),
    fullName: text("full_name").notNull(),
    rollNo: text("roll_no").notNull(),
    email: text().notNull(),
    yearOfStudy: text("year_of_study").notNull(),
    domain: eventDomainEnum("domain").notNull(),
    extraFields: jsonb("extra_fields").notNull().default({}),
    shortCode: text("short_code").notNull().unique(),
    qrToken: text("qr_token").notNull().unique(),
    status: text().notNull().default("registered"),
    source: text().notNull().default("online"),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    checkedInBy: text("checked_in_by").references(() => user.id, {
      onDelete: "set null",
    }),
    nominatedAt: timestamp("nominated_at", { withTimezone: true }),
    nominatedBy: text("nominated_by").references(() => user.id, {
      onDelete: "set null",
    }),
    inviteSentAt: timestamp("invite_sent_at", { withTimezone: true }),
    inviteJobId: uuid("invite_job_id"),
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("event_reg_campaign_roll_unique").on(
      t.campaignId,
      sql`lower(${t.rollNo})`,
    ),
    uniqueIndex("event_reg_campaign_email_unique").on(
      t.campaignId,
      sql`lower(${t.email})`,
    ),
    index("event_reg_campaign_status_idx").on(t.campaignId, t.status),
    index("event_reg_campaign_domain_idx").on(t.campaignId, t.domain),
    index("event_reg_campaign_year_idx").on(t.campaignId, t.yearOfStudy),
    index("event_reg_created_idx").on(t.createdAt),
  ],
);

export const eventEvaluations = pgTable(
  "event_evaluations",
  {
    id: uuid().defaultRandom().primaryKey(),
    registrationId: uuid("registration_id")
      .notNull()
      .references(() => eventRegistrations.id, { onDelete: "cascade" }),
    proctorUserId: text("proctor_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    proctorName: text("proctor_name").notNull(),
    criteria: jsonb().notNull().default([]),
    totalMarks: integer("total_marks").notNull().default(0),
    maxTotalMarks: integer("max_total_marks").notNull().default(0),
    overallComment: text("overall_comment").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("event_eval_reg_proctor_unique").on(
      t.registrationId,
      t.proctorUserId,
    ),
    index("event_eval_registration_idx").on(t.registrationId),
  ],
);

export const eventFeedback = pgTable(
  "event_feedback",
  {
    id: uuid().defaultRandom().primaryKey(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => eventCampaigns.id, { onDelete: "cascade" }),
    registrationId: uuid("registration_id")
      .notNull()
      .unique()
      .references(() => eventRegistrations.id, { onDelete: "cascade" }),
    rating: integer().notNull(),
    comment: text().notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("event_feedback_campaign_created_idx").on(t.campaignId, t.createdAt),
  ],
);

export const eventApplicants = pgTable(
  "event_applicants",
  {
    id: uuid().defaultRandom().primaryKey(),
    googleSub: text("google_sub").notNull().unique(),
    email: text().notNull(),
    name: text().notNull(),
    avatarUrl: text("avatar_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("event_applicants_email_lower_unique").on(sql`lower(${t.email})`),
  ],
);

export const eventApplicantSessions = pgTable(
  "event_applicant_sessions",
  {
    id: uuid().defaultRandom().primaryKey(),
    applicantId: uuid("applicant_id")
      .notNull()
      .references(() => eventApplicants.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("event_applicant_sessions_applicant_idx").on(t.applicantId),
    index("event_applicant_sessions_expires_idx").on(t.expiresAt),
  ],
);
