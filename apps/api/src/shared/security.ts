import { createHmac } from "node:crypto";
import { sql } from "drizzle-orm";
import {
  getDrizzle,
  schema,
  type Queryable,
} from "../db/index.js";
import { config } from "../config/env.js";
import { tooManyRequests } from "./errors.js";

export interface SecurityRepository {
  incrementRateLimit(key: string, windowSeconds: number): Promise<number>;
}

export function createDrizzleSecurityRepository(
  session: Queryable,
): SecurityRepository {
  const orm = getDrizzle(session);
  return {
    async incrementRateLimit(key, windowSeconds) {
      const expiresAtExpr = sql`now() + ${windowSeconds} * interval '1 second'`;
      const [row] = await orm
        .insert(schema.rateLimits)
        .values({
          key,
          count: 1,
          expiresAt: expiresAtExpr,
        })
        .onConflictDoUpdate({
          target: schema.rateLimits.key,
          set: {
            count: sql`CASE WHEN ${schema.rateLimits.expiresAt} < now() THEN 1 ELSE ${schema.rateLimits.count} + 1 END`,
            expiresAt: sql`CASE WHEN ${schema.rateLimits.expiresAt} < now() THEN excluded.expires_at ELSE ${schema.rateLimits.expiresAt} END`,
          },
        })
        .returning({ count: schema.rateLimits.count });
      return Number(row?.count ?? 1);
    },
  };
}

function isSecurityRepository(
  store: SecurityRepository | Queryable,
): store is SecurityRepository {
  return typeof (store as SecurityRepository).incrementRateLimit === "function";
}

export const hashIp = (ip: string): string =>
  createHmac("sha256", config.IP_HASH_PEPPER).update(ip).digest("hex");

export async function rateLimit(
  store: SecurityRepository | Queryable,
  key: string,
  limit: number,
  seconds: number,
  message = "Too many requests; try again later",
): Promise<void> {
  const repo = isSecurityRepository(store)
    ? store
    : createDrizzleSecurityRepository(store);
  const count = await repo.incrementRateLimit(key, seconds);
  if (count > limit) {
    throw tooManyRequests(message);
  }
}
