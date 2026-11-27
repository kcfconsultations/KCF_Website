import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "./schema.js";

export type DrizzleDb = NodePgDatabase<typeof schema>;

export class DatabaseUniqueViolationError extends Error {
  readonly code = "23505";

  constructor(
    message = "A record with that identifier already exists",
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "DatabaseUniqueViolationError";
  }
}

export function isUniqueViolationError(error: unknown): boolean {
  if (error instanceof DatabaseUniqueViolationError) return true;
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: unknown; cause?: { code?: unknown } };
  return record.code === "23505" || record.cause?.code === "23505";
}

export interface Queryable {
  readonly orm?: DrizzleDb;
  query(
    text: string,
    values?: any[],
  ): Promise<{ rows: any[]; rowCount?: number | null }>;
}

export interface Database extends Queryable {
  ping?(): Promise<void>;
  transaction<T>(fn: (client: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}
