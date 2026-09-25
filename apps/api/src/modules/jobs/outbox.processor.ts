import type { Database } from "../../../../../packages/db/src/index.js";
import { MailDeliveryError } from "../../integrations/gmail.js";
import { deliverJob } from "./outbox.handlers.js";
import { claimNextJob, completeJob, failJob } from "./outbox.repository.js";

export async function runOutboxOnce(
  db: Database,
  deliver: (job: any) => Promise<string | void> = (job: any) =>
    deliverJob(db, job),
) {
  const job = await claimNextJob(db);
  if (!job) return false;
  try {
    const providerMessageId = await deliver(job);
    await completeJob(
      db,
      job,
      typeof providerMessageId === "string" ? providerMessageId : undefined,
    );
  } catch (error) {
    const mailError = error instanceof MailDeliveryError ? error : undefined;
    await failJob(db, job, {
      retryable: mailError?.retryable,
      retryAfterSeconds: mailError?.retryAfterSeconds,
      message:
        mailError?.message ??
        "Delivery failed; check provider configuration or availability",
    });
  }
  return true;
}

export async function processOutboxBatch(db: Database, limit = 5) {
  let processed = 0;
  while (processed < limit && (await runOutboxOnce(db))) processed += 1;
  return processed;
}
