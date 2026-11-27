import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import {
  getDrizzle,
  schema,
  type DrizzleDb,
  type Queryable,
} from "../../db/index.js";

export { schema as authDbSchema };

export function createAuthDrizzlePool(
  connectionString: string,
  isWorker: boolean,
): { db: DrizzleDb; close: () => Promise<void> } {
  const pool = new pg.Pool({
    connectionString,
    // Hyperdrive is the shared pool. Keep a Worker request to one auth client.
    max: isWorker ? 1 : 5,
    connectionTimeoutMillis: 5000,
  });
  pool.on("error", () =>
    console.error("Idle authentication database connection failed"),
  );
  return {
    db: drizzle(pool, { schema }),
    close: () => pool.end(),
  };
}

export interface AuthUserRecord {
  id: string;
  email: string;
  name: string;
  role: string;
  disabled: boolean;
}

export interface AuthRepository {
  findActiveInvitedRole(email: string): Promise<string | undefined>;
  markInvitationAccepted(email: string): Promise<void>;
  findUserDisabled(userId: string): Promise<{ disabled: boolean } | undefined>;
  findUserById(userId: string): Promise<AuthUserRecord | undefined>;
}

export function createDrizzleAuthRepository(
  session: Queryable,
): AuthRepository {
  const orm = getDrizzle(session);
  const { adminInvites, user } = schema;

  return {
    async findActiveInvitedRole(email) {
      const [row] = await orm
        .select({ role: adminInvites.role })
        .from(adminInvites)
        .where(
          and(
            eq(adminInvites.email, email.toLowerCase()),
            gt(adminInvites.expiresAt, sql`now()`),
            isNull(adminInvites.acceptedAt),
          ),
        )
        .limit(1);
      return row?.role;
    },

    async markInvitationAccepted(email) {
      await orm
        .update(adminInvites)
        .set({ acceptedAt: sql`now()` })
        .where(eq(adminInvites.email, email.toLowerCase()));
    },

    async findUserDisabled(userId) {
      const [row] = await orm
        .select({ disabled: user.disabled })
        .from(user)
        .where(eq(user.id, userId))
        .limit(1);
      return row;
    },

    async findUserById(userId) {
      const [row] = await orm
        .select({
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          disabled: user.disabled,
        })
        .from(user)
        .where(eq(user.id, userId))
        .limit(1);
      return row;
    },
  };
}
