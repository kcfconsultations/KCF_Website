import { desc, eq, sql } from "drizzle-orm";
import {
  getDrizzle,
  schema,
  type Queryable,
} from "../../db/index.js";

export type InquiryStatus = "new" | "read" | "archived";

export interface InquiryListItem {
  id: string;
  name: string;
  email: string;
  organization: string;
  audience: string;
  message: string;
  status: string;
  created_at: Date;
}

export interface InquiryExportRow {
  name: string;
  email: string;
  organization: string;
  audience: string;
  message: string;
  status: string;
  created_at: Date;
}

export interface InquiriesRepository {
  listRecent(offset: number): Promise<InquiryListItem[]>;
  listAllForExport(): Promise<InquiryExportRow[]>;
  insertDeduplicated(input: {
    requestId: string;
    name: string;
    email: string;
    organization: string;
    audience: string;
    message: string;
    source: string;
    ipHash: string;
  }): Promise<{ id: string } | undefined>;
  findStatusForUpdate(id: string): Promise<{ status: string } | undefined>;
  updateStatus(id: string, status: InquiryStatus): Promise<void>;
  deleteInquiryAndJobs(id: string): Promise<void>;
}

export function createDrizzleInquiriesRepository(
  session: Queryable,
): InquiriesRepository {
  const orm = getDrizzle(session);
  const { inquiries, outboxJobs } = schema;

  return {
    async listRecent(offset) {
      return orm
        .select({
          id: inquiries.id,
          name: inquiries.name,
          email: inquiries.email,
          organization: inquiries.organization,
          audience: inquiries.audience,
          message: inquiries.message,
          status: inquiries.status,
          created_at: inquiries.createdAt,
        })
        .from(inquiries)
        .orderBy(desc(inquiries.createdAt))
        .limit(100)
        .offset(offset);
    },

    async listAllForExport() {
      return orm
        .select({
          name: inquiries.name,
          email: inquiries.email,
          organization: inquiries.organization,
          audience: inquiries.audience,
          message: inquiries.message,
          status: inquiries.status,
          created_at: inquiries.createdAt,
        })
        .from(inquiries)
        .orderBy(desc(inquiries.createdAt));
    },

    async insertDeduplicated(input) {
      const [row] = await orm
        .insert(inquiries)
        .values({
          requestId: input.requestId,
          name: input.name,
          email: input.email,
          organization: input.organization,
          audience: input.audience,
          message: input.message,
          consent: true,
          source: input.source,
          ipHash: input.ipHash,
        })
        .onConflictDoNothing({ target: inquiries.requestId })
        .returning({ id: inquiries.id });
      return row;
    },

    async findStatusForUpdate(id) {
      const [row] = await orm
        .select({ status: inquiries.status })
        .from(inquiries)
        .where(eq(inquiries.id, id))
        .for("update");
      return row;
    },

    async updateStatus(id, status) {
      await orm
        .update(inquiries)
        .set({ status })
        .where(eq(inquiries.id, id));
    },

    async deleteInquiryAndJobs(id) {
      await orm
        .delete(outboxJobs)
        .where(sql`${outboxJobs.payload}->>'inquiryId' = ${id}`);
      await orm.delete(inquiries).where(eq(inquiries.id, id));
    },
  };
}
