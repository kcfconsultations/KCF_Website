import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import {
  DatabaseUniqueViolationError,
  isUniqueViolationError,
  type Database,
  type DrizzleDb,
  type Queryable,
} from "./ports.js";
import * as schema from "./schema.js";

function normalizeDbError(error: unknown): never {
  if (isUniqueViolationError(error)) {
    throw new DatabaseUniqueViolationError(undefined, { cause: error });
  }
  throw error;
}

function wrapPgExecutor(executor: {
  query(queryTextOrConfig: any, values?: any[]): Promise<any>;
}) {
  return {
    async query(queryTextOrConfig: any, values?: any[]) {
      try {
        return await executor.query(queryTextOrConfig, values);
      } catch (error) {
        normalizeDbError(error);
      }
    },
  };
}

export function getDrizzle(session: Queryable): DrizzleDb {
  if (session.orm) return session.orm;
  const adapter = {
    async query(
      configOrText: string | { text: string; rowMode?: string },
      values?: any[],
    ) {
      const text =
        typeof configOrText === "string" ? configOrText : configOrText.text;
      try {
        const result = await session.query(text, values);
        if (
          typeof configOrText === "object" &&
          configOrText.rowMode === "array"
        ) {
          return {
            ...result,
            rows: result.rows.map((row) =>
              Array.isArray(row) ? row : Object.values(row),
            ),
          };
        }
        return result;
      } catch (error) {
        normalizeDbError(error);
      }
    },
  };
  return drizzle(adapter as any, { schema });
}

export function createDatabase(url: string): Database {
  const pool = new pg.Pool({
    connectionString: url,
    max: 10,
    connectionTimeoutMillis: 5000,
  });
  pool.on("error", () => console.error("Idle database connection failed"));
  const wrappedPool = wrapPgExecutor(pool);
  const orm = drizzle(wrappedPool as any, { schema });

  return {
    orm,
    query: (text, values) => wrappedPool.query(text, values),
    async ping() {
      await wrappedPool.query("SELECT 1");
    },
    close: () => pool.end(),
    async transaction(fn) {
      const poolClient = await pool.connect();
      const wrappedClient = wrapPgExecutor(poolClient);
      const txSession: Queryable = {
        orm: drizzle(wrappedClient as any, { schema }),
        query: (text, values) => wrappedClient.query(text, values),
      };
      try {
        await poolClient.query("BEGIN");
        const result = await fn(txSession);
        await poolClient.query("COMMIT");
        return result;
      } catch (error) {
        await poolClient.query("ROLLBACK");
        if (isUniqueViolationError(error)) {
          throw new DatabaseUniqueViolationError(undefined, { cause: error });
        }
        throw error;
      } finally {
        poolClient.release();
      }
    },
  };
}

// Hyperdrive owns the cross-invocation pool. A Worker invocation keeps one
// client so transactions stay pinned to the same PostgreSQL connection.
export async function createRequestDatabase(url: string): Promise<Database> {
  const client = new pg.Client({ connectionString: url });
  let connection: Promise<void> | undefined;
  let connected = false;
  let txDepth = 0;

  const connect = () => {
    connection ??= client.connect().then(() => {
      connected = true;
    });
    return connection;
  };

  const lazyExecutor = wrapPgExecutor({
    async query(queryTextOrConfig: any, values?: any[]) {
      await connect();
      return client.query(queryTextOrConfig, values);
    },
  });
  const orm = drizzle(lazyExecutor as any, { schema });

  return {
    orm,
    query: (text, values) => lazyExecutor.query(text, values),
    async ping() {
      await lazyExecutor.query("SELECT 1");
    },
    async close() {
      if (!connection) return;
      try {
        await connection;
      } catch {
        return;
      }
      if (connected) await client.end();
    },
    async transaction(fn) {
      await connect();
      const depth = txDepth++;
      const savepoint = `kcf_sp_${depth}`;
      const txSession: Queryable = {
        orm,
        query: (text, values) => lazyExecutor.query(text, values),
      };
      try {
        await client.query(depth === 0 ? "BEGIN" : `SAVEPOINT ${savepoint}`);
        const result = await fn(txSession);
        await client.query(
          depth === 0 ? "COMMIT" : `RELEASE SAVEPOINT ${savepoint}`,
        );
        return result;
      } catch (error) {
        await client.query(
          depth === 0 ? "ROLLBACK" : `ROLLBACK TO SAVEPOINT ${savepoint}`,
        );
        if (isUniqueViolationError(error)) {
          throw new DatabaseUniqueViolationError(undefined, { cause: error });
        }
        throw error;
      } finally {
        txDepth--;
      }
    },
  };
}
