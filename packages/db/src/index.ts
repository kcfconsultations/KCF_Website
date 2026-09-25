import pg from "pg";
export interface Queryable {
  query(
    text: string,
    values?: any[],
  ): Promise<{ rows: any[]; rowCount?: number | null }>;
}
export interface Database extends Queryable {
  transaction<T>(fn: (client: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}
export function createDatabase(url: string): Database {
  const pool = new pg.Pool({
    connectionString: url,
    max: 10,
    connectionTimeoutMillis: 5000,
  });
  pool.on("error", () => console.error("Idle database connection failed"));
  return {
    query: (text, values) => pool.query(text, values),
    close: () => pool.end(),
    async transaction(fn) {
      const c = await pool.connect();
      try {
        await c.query("BEGIN");
        const result = await fn(c);
        await c.query("COMMIT");
        return result;
      } catch (error) {
        await c.query("ROLLBACK");
        throw error;
      } finally {
        c.release();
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
  const connect = () => {
    connection ??= client.connect().then(() => {
      connected = true;
    });
    return connection;
  };
  return {
    async query(text, values) {
      await connect();
      return client.query(text, values);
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
      try {
        await client.query("BEGIN");
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    },
  };
}
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function audit(
  db: Queryable,
  actor: string,
  action: string,
  resource: string,
  before: unknown = null,
  after: unknown = null,
  ipHash: string | null = null,
) {
  await db.query(
    'INSERT INTO audit_logs(actor,action,resource,"before","after",ip_hash) VALUES($1,$2,$3,$4,$5,$6)',
    [
      actor,
      action,
      resource,
      JSON.stringify(before),
      JSON.stringify(after),
      ipHash,
    ],
  );
}
export async function enqueue(db: Queryable, type: string, payload: unknown) {
  await db.query("INSERT INTO outbox_jobs(type,payload) VALUES($1,$2)", [
    type,
    JSON.stringify(payload),
  ]);
}
