import {
  and,
  asc,
  desc,
  eq,
  gt,
  isNull,
  lt,
  lte,
  or,
  sql,
} from "drizzle-orm";
import {
  getDrizzle,
  schema,
  type Queryable,
} from "../../db/index.js";

export interface OutboxJobRecord {
  id: string;
  type: string;
  payload: any;
  status: string;
  attempts: number;
  available_at: Date;
  locked_at: Date | null;
  last_error: string | null;
  created_at: Date;
}

export interface OutboxJobListItem {
  id: string;
  type: string;
  status: string;
  attempts: number;
  last_error: string | null;
  created_at: Date;
}

export interface JobInquirySnapshot {
  id: string;
  name: string;
  email: string;
  organization: string;
  audience: string;
  message: string;
  created_at: Date;
}

export interface JobInviteSnapshot {
  id: string;
  email: string;
  role: string;
  expires_at: Date;
  accepted_at: Date | null;
}

export interface JobAssignedTaskSnapshot {
  id: string;
  status: string;
  email: string;
  name: string;
  disabled: boolean;
  title: string;
  deadline: Date;
  max_points: number;
  auto_award_points: boolean;
  archived_at: Date | null;
}

export interface JobReviewedTaskSnapshot {
  id: string;
  status: string;
  awarded_points: number | null;
  evaluation_feedback: string;
  email: string;
  name: string;
  disabled: boolean;
  title: string;
  max_points: number;
}

export interface JobsRepository {
  listRecent(): Promise<OutboxJobListItem[]>;
  retryFailedJob(id: string): Promise<void>;
  findClaimableJobForUpdateSkipLocked(): Promise<OutboxJobRecord | undefined>;
  markJobProcessing(id: string): Promise<OutboxJobRecord>;
  completeJob(
    id: string,
    attempts: number,
    providerMessageId?: string,
  ): Promise<void>;
  failJob(
    id: string,
    attempts: number,
    status: "pending" | "failed",
    delaySeconds: number,
    message: string,
  ): Promise<void>;
  findInquiryById(id: string): Promise<JobInquirySnapshot | undefined>;
  findActiveInviteById(id: string): Promise<JobInviteSnapshot | undefined>;
  findAssignmentForAssignedEmail(
    assignmentId: string,
  ): Promise<JobAssignedTaskSnapshot | undefined>;
  findAssignmentForReviewedEmail(
    assignmentId: string,
  ): Promise<JobReviewedTaskSnapshot | undefined>;
  purgeExpiredRecords(): Promise<string[]>;
}

const selectJobColumns = {
  id: schema.outboxJobs.id,
  type: schema.outboxJobs.type,
  payload: schema.outboxJobs.payload,
  status: schema.outboxJobs.status,
  attempts: schema.outboxJobs.attempts,
  available_at: schema.outboxJobs.availableAt,
  locked_at: schema.outboxJobs.lockedAt,
  last_error: schema.outboxJobs.lastError,
  created_at: schema.outboxJobs.createdAt,
};

export function createDrizzleJobsRepository(
  session: Queryable,
): JobsRepository {
  const orm = getDrizzle(session);
  const {
    adminInvites,
    inquiries,
    mediaAssets,
    outboxJobs,
    rateLimits,
    taskAssignments,
    tasks,
    user,
  } = schema;

  return {
    async listRecent() {
      return orm
        .select({
          id: outboxJobs.id,
          type: outboxJobs.type,
          status: outboxJobs.status,
          attempts: outboxJobs.attempts,
          last_error: outboxJobs.lastError,
          created_at: outboxJobs.createdAt,
        })
        .from(outboxJobs)
        .orderBy(desc(outboxJobs.createdAt))
        .limit(100);
    },

    async retryFailedJob(id) {
      await orm
        .update(outboxJobs)
        .set({
          status: "pending",
          attempts: 0,
          availableAt: sql`now()`,
        })
        .where(and(eq(outboxJobs.id, id), eq(outboxJobs.status, "failed")));
    },

    async findClaimableJobForUpdateSkipLocked() {
      const [row] = await orm
        .select(selectJobColumns)
        .from(outboxJobs)
        .where(
          or(
            and(
              eq(outboxJobs.status, "pending"),
              lte(outboxJobs.availableAt, sql`now()`),
            ),
            and(
              eq(outboxJobs.status, "processing"),
              lt(outboxJobs.lockedAt, sql`now() - interval '5 minutes'`),
            ),
          ),
        )
        .orderBy(asc(outboxJobs.createdAt))
        .for("update", { skipLocked: true })
        .limit(1);
      return row;
    },

    async markJobProcessing(id) {
      const [row] = await orm
        .update(outboxJobs)
        .set({
          status: "processing",
          lockedAt: sql`now()`,
          attempts: sql`${outboxJobs.attempts} + 1`,
        })
        .where(eq(outboxJobs.id, id))
        .returning(selectJobColumns);
      return row;
    },

    async completeJob(id, attempts, providerMessageId) {
      const patchJson = JSON.stringify(
        providerMessageId ? { providerMessageId } : {},
      );
      await orm
        .update(outboxJobs)
        .set({
          status: "done",
          lastError: null,
          payload: sql`${outboxJobs.payload} || ${patchJson}::jsonb`,
        })
        .where(and(eq(outboxJobs.id, id), eq(outboxJobs.attempts, attempts)));
    },

    async failJob(id, attempts, status, delaySeconds, message) {
      await orm
        .update(outboxJobs)
        .set({
          status,
          lastError: message,
          availableAt: sql`now() + ${delaySeconds} * interval '1 second'`,
        })
        .where(and(eq(outboxJobs.id, id), eq(outboxJobs.attempts, attempts)));
    },

    async findInquiryById(id) {
      const [row] = await orm
        .select({
          id: inquiries.id,
          name: inquiries.name,
          email: inquiries.email,
          organization: inquiries.organization,
          audience: inquiries.audience,
          message: inquiries.message,
          created_at: inquiries.createdAt,
        })
        .from(inquiries)
        .where(eq(inquiries.id, id))
        .limit(1);
      return row;
    },

    async findActiveInviteById(id) {
      const [row] = await orm
        .select({
          id: adminInvites.id,
          email: adminInvites.email,
          role: adminInvites.role,
          expires_at: adminInvites.expiresAt,
          accepted_at: adminInvites.acceptedAt,
        })
        .from(adminInvites)
        .where(
          and(
            eq(adminInvites.id, id),
            isNull(adminInvites.acceptedAt),
            gt(adminInvites.expiresAt, sql`now()`),
          ),
        )
        .limit(1);
      return row;
    },

    async findAssignmentForAssignedEmail(assignmentId) {
      const [row] = await orm
        .select({
          id: taskAssignments.id,
          status: taskAssignments.status,
          email: user.email,
          name: user.name,
          disabled: user.disabled,
          title: tasks.title,
          deadline: tasks.deadline,
          max_points: tasks.maxPoints,
          auto_award_points: tasks.autoAwardPoints,
          archived_at: tasks.archivedAt,
        })
        .from(taskAssignments)
        .innerJoin(user, eq(user.id, taskAssignments.assigneeId))
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .where(eq(taskAssignments.id, assignmentId))
        .limit(1);
      return row;
    },

    async findAssignmentForReviewedEmail(assignmentId) {
      const [row] = await orm
        .select({
          id: taskAssignments.id,
          status: taskAssignments.status,
          awarded_points: taskAssignments.awardedPoints,
          evaluation_feedback: taskAssignments.evaluationFeedback,
          email: user.email,
          name: user.name,
          disabled: user.disabled,
          title: tasks.title,
          max_points: tasks.maxPoints,
        })
        .from(taskAssignments)
        .innerJoin(user, eq(user.id, taskAssignments.assigneeId))
        .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
        .where(eq(taskAssignments.id, assignmentId))
        .limit(1);
      return row;
    },

    async purgeExpiredRecords() {
      await orm
        .delete(outboxJobs)
        .where(
          sql`${outboxJobs.payload}->>'inquiryId' IN (SELECT id::text FROM inquiries WHERE created_at < now() - interval '12 months')`,
        );
      await orm
        .delete(inquiries)
        .where(lt(inquiries.createdAt, sql`now() - interval '12 months'`));
      await orm.delete(rateLimits).where(lt(rateLimits.expiresAt, sql`now()`));
      await orm
        .delete(outboxJobs)
        .where(
          and(
            eq(outboxJobs.status, "done"),
            lt(outboxJobs.createdAt, sql`now() - interval '30 days'`),
          ),
        );
      const abandoned = await orm
        .update(mediaAssets)
        .set({
          deletedAt: sql`now()`,
          status: "deleted",
        })
        .where(
          and(
            eq(mediaAssets.status, "pending"),
            lt(mediaAssets.createdAt, sql`now() - interval '1 day'`),
          ),
        )
        .returning({ public_id: mediaAssets.publicId });
      return abandoned.map((row) => row.public_id);
    },
  };
}
