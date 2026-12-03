import { and, eq, gt, sql } from "drizzle-orm";
import { getDrizzle, schema, type Queryable } from "../../db/index.js";

export interface EventApplicantRecord {
  id: string;
  googleSub: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  createdAt: Date;
  lastLoginAt: Date;
}

export interface EventAuthRepository {
  upsertApplicant(input: {
    googleSub: string;
    email: string;
    name: string;
    avatarUrl: string | null;
  }): Promise<EventApplicantRecord>;
  createSession(input: {
    applicantId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
  findActiveApplicantByTokenHash(
    tokenHash: string,
  ): Promise<EventApplicantRecord | undefined>;
  deleteSessionByTokenHash(tokenHash: string): Promise<void>;
}

export function createDrizzleEventAuthRepository(
  session: Queryable,
): EventAuthRepository {
  const orm = getDrizzle(session);
  const { eventApplicants, eventApplicantSessions } = schema;

  return {
    async upsertApplicant(input) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const [row] = await orm
        .insert(eventApplicants)
        .values({
          googleSub: input.googleSub,
          email: normalizedEmail,
          name: input.name,
          avatarUrl: input.avatarUrl,
        })
        .onConflictDoUpdate({
          target: eventApplicants.googleSub,
          set: {
            email: normalizedEmail,
            name: input.name,
            avatarUrl: input.avatarUrl,
            lastLoginAt: sql`now()`,
          },
        })
        .returning();
      return row;
    },

    async createSession(input) {
      await orm.insert(eventApplicantSessions).values({
        applicantId: input.applicantId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      });
    },

    async findActiveApplicantByTokenHash(tokenHash) {
      const [row] = await orm
        .select({
          id: eventApplicants.id,
          googleSub: eventApplicants.googleSub,
          email: eventApplicants.email,
          name: eventApplicants.name,
          avatarUrl: eventApplicants.avatarUrl,
          createdAt: eventApplicants.createdAt,
          lastLoginAt: eventApplicants.lastLoginAt,
        })
        .from(eventApplicantSessions)
        .innerJoin(
          eventApplicants,
          eq(eventApplicants.id, eventApplicantSessions.applicantId),
        )
        .where(
          and(
            eq(eventApplicantSessions.tokenHash, tokenHash),
            gt(eventApplicantSessions.expiresAt, sql`now()`),
          ),
        )
        .limit(1);
      return row;
    },

    async deleteSessionByTokenHash(tokenHash) {
      await orm
        .delete(eventApplicantSessions)
        .where(eq(eventApplicantSessions.tokenHash, tokenHash));
    },
  };
}
