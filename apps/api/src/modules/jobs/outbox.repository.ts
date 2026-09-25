import type { Database } from "../../../../../packages/db/src/index.js";

export async function claimNextJob(db: Database) {
  return db.transaction(async (client) => {
    const job = (
      await client.query(
        "SELECT * FROM outbox_jobs WHERE (status='pending' AND available_at<=now()) OR (status='processing' AND locked_at<now()-interval '5 minutes') ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1",
      )
    ).rows[0];
    if (!job) return null;
    return (
      await client.query(
        "UPDATE outbox_jobs SET status='processing',locked_at=now(),attempts=attempts+1 WHERE id=$1 RETURNING *",
        [job.id],
      )
    ).rows[0];
  });
}

export async function completeJob(
  db: Database,
  job: any,
  providerMessageId?: string,
) {
  await db.query(
    "UPDATE outbox_jobs SET status='done',last_error=NULL,payload=payload || $3::jsonb WHERE id=$1 AND attempts=$2",
    [
      job.id,
      job.attempts,
      JSON.stringify(providerMessageId ? { providerMessageId } : {}),
    ],
  );
}

export async function failJob(
  db: Database,
  job: any,
  error: { message: string; retryable?: boolean; retryAfterSeconds?: number },
) {
  await db.query(
    "UPDATE outbox_jobs SET status=$2,last_error=$5,available_at=now()+$3*interval '1 second' WHERE id=$1 AND attempts=$4",
    [
      job.id,
      job.attempts >= 8 || error.retryable === false ? "failed" : "pending",
      Math.max(
        Math.min(3600, 30 * 2 ** job.attempts),
        error.retryAfterSeconds ?? 0,
      ),
      job.attempts,
      error.message,
    ],
  );
}
