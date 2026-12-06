import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import {
  DEFAULT_EVENT_EXTRA_FIELDS,
  EVENT_DOMAINS,
  type EventDomain,
  type EventFieldDefinition,
  type EventRegistrationStatus,
} from "@kcf/contracts";
import { getDrizzle, schema, type Queryable } from "../../db/index.js";

export interface EventCampaignRecord {
  id: string;
  slug: string;
  title: string;
  registrationOpen: boolean;
  formSchema: EventFieldDefinition[];
  createdAt: Date;
  updatedAt: Date;
}

export interface EventRegistrationRecord {
  id: string;
  campaignId: string;
  requestId: string;
  fullName: string;
  rollNo: string;
  email: string;
  yearOfStudy: string;
  domain: EventDomain;
  extraFields: Record<string, string>;
  shortCode: string;
  qrToken: string;
  status: string;
  source: string;
  checkedInAt: Date | null;
  checkedInBy: string | null;
  nominatedAt: Date | null;
  nominatedBy: string | null;
  inviteSentAt: Date | null;
  inviteJobId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventEvaluationRecord {
  id: string;
  registrationId: string;
  proctorUserId: string;
  proctorName: string;
  criteria: { name: string; marks: number; maxMarks: number; comment: string }[];
  totalMarks: number;
  maxTotalMarks: number;
  overallComment: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventFeedbackRecord {
  id: string;
  campaignId: string;
  registrationId: string;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventFeedbackWithApplicant {
  id: string;
  registrationId: string;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
  fullName: string;
  rollNo: string;
  email: string;
  domain: EventDomain;
  yearOfStudy: string;
}

export interface RegistrationFilter {
  domain?: string;
  yearOfStudy?: string;
  status?: string;
  statuses?: string[];
  q?: string;
}

export interface EventsRepository {
  findOrCreateCampaign(slug: string): Promise<EventCampaignRecord>;
  findCampaignBySlug(slug: string): Promise<EventCampaignRecord | undefined>;
  findByRequestId(requestId: string): Promise<EventRegistrationRecord | undefined>;
  findRegistrationByEmailOrRoll(
    campaignId: string,
    email: string,
    rollNo: string,
  ): Promise<EventRegistrationRecord | undefined>;
  findConflictByRollOrEmail(
    campaignId: string,
    rollNo: string,
    email: string,
  ): Promise<{ field: "rollNo" | "email" } | undefined>;
  insertRegistration(input: {
    campaignId: string;
    requestId: string;
    fullName: string;
    rollNo: string;
    email: string;
    yearOfStudy: string;
    domain: EventDomain;
    extraFields: Record<string, string>;
    shortCode: string;
    qrToken: string;
    status: EventRegistrationStatus;
    source: "online" | "walk_in";
    checkedInAt: Date | null;
    checkedInBy: string | null;
    ipHash: string | null;
  }): Promise<EventRegistrationRecord>;
  listRegistrations(
    campaignId: string,
    filters?: RegistrationFilter,
  ): Promise<EventRegistrationRecord[]>;
  getCampaignCounts(campaignId: string): Promise<{
    total: number;
    byDomain: Record<string, number>;
    byStatus: Record<string, number>;
    byYear: Record<string, number>;
  }>;
  findRegistrationById(id: string): Promise<EventRegistrationRecord | undefined>;
  findRegistrationByCode(
    campaignId: string,
    code: string,
  ): Promise<EventRegistrationRecord | undefined>;
  markCheckedIn(
    id: string,
    actorId: string,
  ): Promise<EventRegistrationRecord | undefined>;
  upsertEvaluation(input: {
    registrationId: string;
    proctorUserId: string;
    proctorName: string;
    criteria: { name: string; marks: number; maxMarks: number; comment: string }[];
    totalMarks: number;
    maxTotalMarks: number;
    overallComment: string;
  }): Promise<EventEvaluationRecord>;
  markEvaluatedIfBeingEvaluated(registrationId: string): Promise<void>;
  listEvaluationsForRegistration(
    registrationId: string,
  ): Promise<EventEvaluationRecord[]>;
  listEvaluationsForCampaign(
    campaignId: string,
    filters?: RegistrationFilter,
  ): Promise<
    Array<{
      evaluation: EventEvaluationRecord;
      registration: EventRegistrationRecord;
    }>
  >;
  listEvaluationsByRegistrationIds(
    registrationIds: string[],
  ): Promise<EventEvaluationRecord[]>;
  setNomination(
    id: string,
    nominated: boolean,
    actorId: string,
  ): Promise<EventRegistrationRecord | undefined>;
  findByIdentifiers(
    campaignId: string,
    identifiers: string[],
  ): Promise<EventRegistrationRecord[]>;
  bulkNominate(ids: string[], actorId: string): Promise<number>;
  listUninvitedNominated(
    campaignId: string,
    registrationIds?: string[],
  ): Promise<EventRegistrationRecord[]>;
  markInviteQueued(id: string): Promise<void>;
  deleteRegistrationById(
    campaignId: string,
    id: string,
  ): Promise<EventRegistrationRecord | undefined>;
  findFeedbackByRegistrationId(
    registrationId: string,
  ): Promise<EventFeedbackRecord | undefined>;
  upsertFeedback(input: {
    campaignId: string;
    registrationId: string;
    rating: number;
    comment: string;
  }): Promise<EventFeedbackRecord>;
  listFeedbackForCampaign(
    campaignId: string,
  ): Promise<EventFeedbackWithApplicant[]>;
}

const registrationSelect = {
  id: schema.eventRegistrations.id,
  campaignId: schema.eventRegistrations.campaignId,
  requestId: schema.eventRegistrations.requestId,
  fullName: schema.eventRegistrations.fullName,
  rollNo: schema.eventRegistrations.rollNo,
  email: schema.eventRegistrations.email,
  yearOfStudy: schema.eventRegistrations.yearOfStudy,
  domain: schema.eventRegistrations.domain,
  extraFields: schema.eventRegistrations.extraFields,
  shortCode: schema.eventRegistrations.shortCode,
  qrToken: schema.eventRegistrations.qrToken,
  status: schema.eventRegistrations.status,
  source: schema.eventRegistrations.source,
  checkedInAt: schema.eventRegistrations.checkedInAt,
  checkedInBy: schema.eventRegistrations.checkedInBy,
  nominatedAt: schema.eventRegistrations.nominatedAt,
  nominatedBy: schema.eventRegistrations.nominatedBy,
  inviteSentAt: schema.eventRegistrations.inviteSentAt,
  inviteJobId: schema.eventRegistrations.inviteJobId,
  createdAt: schema.eventRegistrations.createdAt,
  updatedAt: schema.eventRegistrations.updatedAt,
};

function mapReg(row: any): EventRegistrationRecord {
  return {
    ...row,
    extraFields:
      row.extraFields && typeof row.extraFields === "object"
        ? (row.extraFields as Record<string, string>)
        : {},
  };
}

function mapEval(row: any): EventEvaluationRecord {
  return {
    ...row,
    criteria: Array.isArray(row.criteria) ? row.criteria : [],
  };
}

export function createDrizzleEventsRepository(
  session: Queryable,
): EventsRepository {
  const orm = getDrizzle(session);
  const {
    eventCampaigns,
    eventRegistrations,
    eventEvaluations,
    eventFeedback,
  } = schema;

  function buildRegistrationWhere(
    campaignId: string,
    filters?: RegistrationFilter,
  ) {
    const clauses = [eq(eventRegistrations.campaignId, campaignId)];
    if (filters?.domain) {
      if ((EVENT_DOMAINS as readonly string[]).includes(filters.domain)) {
        clauses.push(
          eq(eventRegistrations.domain, filters.domain as EventDomain),
        );
      } else {
        clauses.push(sql`false`);
      }
    }
    if (filters?.yearOfStudy) {
      clauses.push(eq(eventRegistrations.yearOfStudy, filters.yearOfStudy));
    }
    if (filters?.status) {
      clauses.push(eq(eventRegistrations.status, filters.status));
    }
    if (filters?.statuses && filters.statuses.length > 0) {
      clauses.push(inArray(eventRegistrations.status, filters.statuses));
    }
    if (filters?.q) {
      const escaped = filters.q
        .trim()
        .slice(0, 120)
        .replace(/[\\%_]/g, "\\$&");
      const pattern = `%${escaped}%`;
      clauses.push(
        or(
          sql`${eventRegistrations.fullName} ILIKE ${pattern} ESCAPE '\\'`,
          sql`${eventRegistrations.rollNo} ILIKE ${pattern} ESCAPE '\\'`,
          sql`${eventRegistrations.email} ILIKE ${pattern} ESCAPE '\\'`,
          sql`${eventRegistrations.shortCode} ILIKE ${pattern} ESCAPE '\\'`,
        )!,
      );
    }
    return and(...clauses);
  }

  return {
    async findCampaignBySlug(slug) {
      const [row] = await orm
        .select()
        .from(eventCampaigns)
        .where(eq(eventCampaigns.slug, slug))
        .limit(1);
      if (!row) return undefined;
      return {
        ...row,
        formSchema: Array.isArray(row.formSchema)
          ? (row.formSchema as EventFieldDefinition[])
          : DEFAULT_EVENT_EXTRA_FIELDS,
      };
    },

    async findOrCreateCampaign(slug) {
      const existing = await this.findCampaignBySlug(slug);
      if (existing) return existing;
      const [inserted] = await orm
        .insert(eventCampaigns)
        .values({
          slug,
          title: "KCF Recruitment 2026",
          registrationOpen: true,
          formSchema: DEFAULT_EVENT_EXTRA_FIELDS,
        })
        .onConflictDoNothing({ target: eventCampaigns.slug })
        .returning();
      if (inserted) {
        return {
          ...inserted,
          formSchema: DEFAULT_EVENT_EXTRA_FIELDS,
        };
      }
      const refetched = await this.findCampaignBySlug(slug);
      if (!refetched) throw new Error("Failed to resolve event campaign");
      return refetched;
    },

    async findByRequestId(requestId) {
      const [row] = await orm
        .select(registrationSelect)
        .from(eventRegistrations)
        .where(eq(eventRegistrations.requestId, requestId))
        .limit(1);
      return row ? mapReg(row) : undefined;
    },

    async findRegistrationByEmailOrRoll(campaignId, email, rollNo) {
      const [row] = await orm
        .select(registrationSelect)
        .from(eventRegistrations)
        .where(
          and(
            eq(eventRegistrations.campaignId, campaignId),
            or(
              sql`lower(${eventRegistrations.email}) = ${email.toLowerCase()}`,
              sql`lower(${eventRegistrations.rollNo}) = ${rollNo.toLowerCase()}`,
            ),
          ),
        )
        .limit(1);
      return row ? mapReg(row) : undefined;
    },

    async findConflictByRollOrEmail(campaignId, rollNo, email) {
      const [row] = await orm
        .select({
          rollNo: eventRegistrations.rollNo,
          email: eventRegistrations.email,
        })
        .from(eventRegistrations)
        .where(
          and(
            eq(eventRegistrations.campaignId, campaignId),
            or(
              sql`lower(${eventRegistrations.rollNo}) = ${rollNo.toLowerCase()}`,
              sql`lower(${eventRegistrations.email}) = ${email.toLowerCase()}`,
            ),
          ),
        )
        .limit(1);
      if (!row) return undefined;
      if (row.rollNo.toLowerCase() === rollNo.toLowerCase()) {
        return { field: "rollNo" };
      }
      return { field: "email" };
    },

    async insertRegistration(input) {
      const [row] = await orm
        .insert(eventRegistrations)
        .values({
          campaignId: input.campaignId,
          requestId: input.requestId,
          fullName: input.fullName,
          rollNo: input.rollNo,
          email: input.email,
          yearOfStudy: input.yearOfStudy,
          domain: input.domain,
          extraFields: input.extraFields,
          shortCode: input.shortCode,
          qrToken: input.qrToken,
          status: input.status,
          source: input.source,
          checkedInAt: input.checkedInAt,
          checkedInBy: input.checkedInBy,
          ipHash: input.ipHash,
        })
        .returning(registrationSelect);
      return mapReg(row);
    },

    async listRegistrations(campaignId, filters) {
      const rows = await orm
        .select(registrationSelect)
        .from(eventRegistrations)
        .where(buildRegistrationWhere(campaignId, filters))
        .orderBy(desc(eventRegistrations.createdAt));
      return rows.map(mapReg);
    },

    async getCampaignCounts(campaignId) {
      const rows = await orm
        .select({
          domain: eventRegistrations.domain,
          status: eventRegistrations.status,
          yearOfStudy: eventRegistrations.yearOfStudy,
        })
        .from(eventRegistrations)
        .where(eq(eventRegistrations.campaignId, campaignId));

      const byDomain: Record<string, number> = {};
      const byStatus: Record<string, number> = {};
      const byYear: Record<string, number> = {};
      for (const r of rows) {
        byDomain[r.domain] = (byDomain[r.domain] ?? 0) + 1;
        byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
        byYear[r.yearOfStudy] = (byYear[r.yearOfStudy] ?? 0) + 1;
      }
      return { total: rows.length, byDomain, byStatus, byYear };
    },

    async findRegistrationById(id) {
      const [row] = await orm
        .select(registrationSelect)
        .from(eventRegistrations)
        .where(eq(eventRegistrations.id, id))
        .limit(1);
      return row ? mapReg(row) : undefined;
    },

    async findRegistrationByCode(campaignId, code) {
      const cleaned = code.trim();
      if (!cleaned) return undefined;

      // Fastest path: exact unique index match on qrToken
      const [byQr] = await orm
        .select(registrationSelect)
        .from(eventRegistrations)
        .where(
          and(
            eq(eventRegistrations.campaignId, campaignId),
            eq(eventRegistrations.qrToken, cleaned),
          ),
        )
        .limit(1);
      if (byQr) return mapReg(byQr);

      // Fallback: unique index match on shortCode or normalized rollNo
      const upper = cleaned.toUpperCase();
      const [byFallback] = await orm
        .select(registrationSelect)
        .from(eventRegistrations)
        .where(
          and(
            eq(eventRegistrations.campaignId, campaignId),
            or(
              eq(eventRegistrations.shortCode, upper),
              sql`lower(${eventRegistrations.rollNo}) = ${cleaned.toLowerCase()}`,
            ),
          ),
        )
        .limit(1);
      return byFallback ? mapReg(byFallback) : undefined;
    },

    async markCheckedIn(id, actorId) {
      const [row] = await orm
        .update(eventRegistrations)
        .set({
          status: sql`CASE WHEN ${eventRegistrations.status} = 'registered' THEN 'being_evaluated' ELSE ${eventRegistrations.status} END`,
          checkedInAt: sql`COALESCE(${eventRegistrations.checkedInAt}, now())`,
          checkedInBy: sql`COALESCE(${eventRegistrations.checkedInBy}, ${actorId})`,
          updatedAt: new Date(),
        })
        .where(eq(eventRegistrations.id, id))
        .returning(registrationSelect);
      return row ? mapReg(row) : undefined;
    },

    async upsertEvaluation(input) {
      const [row] = await orm
        .insert(eventEvaluations)
        .values({
          registrationId: input.registrationId,
          proctorUserId: input.proctorUserId,
          proctorName: input.proctorName,
          criteria: input.criteria,
          totalMarks: input.totalMarks,
          maxTotalMarks: input.maxTotalMarks,
          overallComment: input.overallComment,
        })
        .onConflictDoUpdate({
          target: [
            eventEvaluations.registrationId,
            eventEvaluations.proctorUserId,
          ],
          set: {
            proctorName: input.proctorName,
            criteria: input.criteria,
            totalMarks: input.totalMarks,
            maxTotalMarks: input.maxTotalMarks,
            overallComment: input.overallComment,
            updatedAt: new Date(),
          },
        })
        .returning();
      return mapEval(row);
    },

    async markEvaluatedIfBeingEvaluated(registrationId) {
      await orm
        .update(eventRegistrations)
        .set({
          status: sql`CASE WHEN ${eventRegistrations.status} IN ('registered', 'being_evaluated') THEN 'evaluated' ELSE ${eventRegistrations.status} END`,
          checkedInAt: sql`COALESCE(${eventRegistrations.checkedInAt}, now())`,
          updatedAt: new Date(),
        })
        .where(eq(eventRegistrations.id, registrationId));
    },

    async listEvaluationsForRegistration(registrationId) {
      const rows = await orm
        .select()
        .from(eventEvaluations)
        .where(eq(eventEvaluations.registrationId, registrationId))
        .orderBy(desc(eventEvaluations.updatedAt));
      return rows.map(mapEval);
    },

    async listEvaluationsByRegistrationIds(registrationIds) {
      if (registrationIds.length === 0) return [];
      const rows = await orm
        .select()
        .from(eventEvaluations)
        .where(inArray(eventEvaluations.registrationId, registrationIds))
        .orderBy(desc(eventEvaluations.updatedAt));
      return rows.map(mapEval);
    },

    async listEvaluationsForCampaign(campaignId, filters) {
      const rows = await orm
        .select({
          evaluation: eventEvaluations,
          registration: registrationSelect,
        })
        .from(eventEvaluations)
        .innerJoin(
          eventRegistrations,
          eq(eventEvaluations.registrationId, eventRegistrations.id),
        )
        .where(buildRegistrationWhere(campaignId, filters))
        .orderBy(desc(eventEvaluations.updatedAt));
      return rows.map((r) => ({
        evaluation: mapEval(r.evaluation),
        registration: mapReg(r.registration),
      }));
    },

    async setNomination(id, nominated, actorId) {
      const [row] = await orm
        .update(eventRegistrations)
        .set(
          nominated
            ? {
                status: sql`CASE WHEN ${eventRegistrations.status} = 'invited' THEN 'invited' ELSE 'nominated' END`,
                nominatedAt: sql`COALESCE(${eventRegistrations.nominatedAt}, now())`,
                nominatedBy: actorId,
                updatedAt: new Date(),
              }
            : {
                status: sql`CASE WHEN ${eventRegistrations.status} = 'nominated' THEN 'evaluated' ELSE ${eventRegistrations.status} END`,
                nominatedAt: null,
                nominatedBy: null,
                updatedAt: new Date(),
              },
        )
        .where(eq(eventRegistrations.id, id))
        .returning(registrationSelect);
      return row ? mapReg(row) : undefined;
    },

    async findByIdentifiers(campaignId, identifiers) {
      const lowers = Array.from(
        new Set(identifiers.map((v) => v.trim().toLowerCase()).filter(Boolean)),
      );
      if (lowers.length === 0) return [];
      const rows = await orm
        .select(registrationSelect)
        .from(eventRegistrations)
        .where(
          and(
            eq(eventRegistrations.campaignId, campaignId),
            or(
              inArray(sql`lower(${eventRegistrations.rollNo})`, lowers),
              inArray(sql`lower(${eventRegistrations.email})`, lowers),
              inArray(sql`lower(${eventRegistrations.shortCode})`, lowers),
            ),
          ),
        );
      return rows.map(mapReg);
    },

    async bulkNominate(ids, actorId) {
      if (ids.length === 0) return 0;
      const updated = await orm
        .update(eventRegistrations)
        .set({
          status: sql`CASE WHEN ${eventRegistrations.status} = 'invited' THEN 'invited' ELSE 'nominated' END`,
          nominatedAt: sql`COALESCE(${eventRegistrations.nominatedAt}, now())`,
          nominatedBy: actorId,
          updatedAt: new Date(),
        })
        .where(inArray(eventRegistrations.id, ids))
        .returning({ id: eventRegistrations.id });
      return updated.length;
    },

    async listUninvitedNominated(campaignId, registrationIds) {
      const clauses = [
        eq(eventRegistrations.campaignId, campaignId),
        eq(eventRegistrations.status, "nominated"),
        sql`${eventRegistrations.inviteSentAt} IS NULL`,
      ];
      if (registrationIds && registrationIds.length > 0) {
        clauses.push(inArray(eventRegistrations.id, registrationIds));
      }
      const rows = await orm
        .select(registrationSelect)
        .from(eventRegistrations)
        .where(and(...clauses))
        .orderBy(desc(eventRegistrations.nominatedAt));
      return rows.map(mapReg);
    },

    async markInviteQueued(id) {
      await orm
        .update(eventRegistrations)
        .set({
          status: "invited",
          inviteSentAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(eventRegistrations.id, id));
    },

    async deleteRegistrationById(campaignId, id) {
      const [row] = await orm
        .delete(eventRegistrations)
        .where(
          and(
            eq(eventRegistrations.id, id),
            eq(eventRegistrations.campaignId, campaignId),
          ),
        )
        .returning(registrationSelect);
      return row ? mapReg(row) : undefined;
    },

    async findFeedbackByRegistrationId(registrationId) {
      const [row] = await orm
        .select()
        .from(eventFeedback)
        .where(eq(eventFeedback.registrationId, registrationId))
        .limit(1);
      return row;
    },

    async upsertFeedback(input) {
      const [row] = await orm
        .insert(eventFeedback)
        .values({
          campaignId: input.campaignId,
          registrationId: input.registrationId,
          rating: input.rating,
          comment: input.comment,
        })
        .onConflictDoUpdate({
          target: eventFeedback.registrationId,
          set: {
            rating: input.rating,
            comment: input.comment,
            updatedAt: new Date(),
          },
        })
        .returning();
      return row;
    },

    async listFeedbackForCampaign(campaignId) {
      const rows = await orm
        .select({
          id: eventFeedback.id,
          registrationId: eventFeedback.registrationId,
          rating: eventFeedback.rating,
          comment: eventFeedback.comment,
          createdAt: eventFeedback.createdAt,
          updatedAt: eventFeedback.updatedAt,
          fullName: eventRegistrations.fullName,
          rollNo: eventRegistrations.rollNo,
          email: eventRegistrations.email,
          domain: eventRegistrations.domain,
          yearOfStudy: eventRegistrations.yearOfStudy,
        })
        .from(eventFeedback)
        .innerJoin(
          eventRegistrations,
          eq(eventFeedback.registrationId, eventRegistrations.id),
        )
        .where(eq(eventFeedback.campaignId, campaignId))
        .orderBy(desc(eventFeedback.updatedAt));
      return rows;
    },
  };
}
