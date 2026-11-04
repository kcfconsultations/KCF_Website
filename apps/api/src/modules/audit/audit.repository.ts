import { desc } from "drizzle-orm";
import {
  getDrizzle,
  schema,
  type Queryable,
} from "../../db/index.js";

export interface AuditLogRecord {
  id: string;
  actor: string;
  action: string;
  resource: string;
  before: unknown;
  after: unknown;
  ip_hash: string | null;
  created_at: Date;
}

export interface AuditRepository {
  listLogs(offset: number, limit?: number): Promise<AuditLogRecord[]>;
}

export function createDrizzleAuditRepository(
  session: Queryable,
): AuditRepository {
  const orm = getDrizzle(session);
  const { auditLogs } = schema;

  return {
    async listLogs(offset, limit = 100) {
      return orm
        .select({
          id: auditLogs.id,
          actor: auditLogs.actor,
          action: auditLogs.action,
          resource: auditLogs.resource,
          before: auditLogs.before,
          after: auditLogs.after,
          ip_hash: auditLogs.ipHash,
          created_at: auditLogs.createdAt,
        })
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(limit)
        .offset(offset);
    },
  };
}
