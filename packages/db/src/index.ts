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
