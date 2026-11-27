import { MailDeliveryError } from "../../integrations/gmail.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import type { Actor } from "../auth/auth.types.js";
import { requireOwner } from "../auth/authorization.js";
import { deliverJob } from "./jobs.handlers.js";
import type { OutboxJobRecord } from "./jobs.repository.js";

export async function claimNextJob(
  store: StoreInput,
): Promise<OutboxJobRecord | null> {
  const uow = resolveUnitOfWork(store);
  return uow.transaction(async (tx) => {
    const candidate = await tx.jobs.findClaimableJobForUpdateSkipLocked();
    if (!candidate) return null;
    return tx.jobs.markJobProcessing(candidate.id);
  });
}

export async function runOutboxOnce(
  store: StoreInput,
  deliver: (job: OutboxJobRecord) => Promise<string | void> = (job) =>
    deliverJob(store, job),
) {
  const uow = resolveUnitOfWork(store);
  const job = await claimNextJob(uow);
  if (!job) return false;
  try {
    const providerMessageId = await deliver(job);
    await uow.jobs.completeJob(
      job.id,
      job.attempts,
      typeof providerMessageId === "string" ? providerMessageId : undefined,
    );
  } catch (error) {
    const mailError = error instanceof MailDeliveryError ? error : undefined;
    const status =
      job.attempts >= 8 || mailError?.retryable === false
        ? "failed"
        : "pending";
    const delaySeconds = Math.max(
      Math.min(3600, 30 * 2 ** job.attempts),
      mailError?.retryAfterSeconds ?? 0,
    );
    await uow.jobs.failJob(
      job.id,
      job.attempts,
      status,
      delaySeconds,
      mailError?.message ??
        "Delivery failed; check provider configuration or availability",
    );
  }
  return true;
}

export async function processOutboxBatch(store: StoreInput, limit = 5) {
  let processed = 0;
  while (processed < limit && (await runOutboxOnce(store))) {
    processed += 1;
  }
  return processed;
}

export async function cleanup(store: StoreInput) {
  const uow = resolveUnitOfWork(store);
  await uow.transaction(async (tx) => {
    const abandonedPublicIds = await tx.jobs.purgeExpiredRecords();
    for (const publicId of abandonedPublicIds) {
      await tx.enqueueJob("media-delete", { publicId });
    }
  });
}

export async function listJobs(store: StoreInput, actor: Actor) {
  requireOwner(actor);
  return resolveUnitOfWork(store).jobs.listRecent();
}

export async function retryJob(
  store: StoreInput,
  actor: Actor,
  jobId: string,
) {
  requireOwner(actor);
  const uow = resolveUnitOfWork(store);
  await uow.jobs.retryFailedJob(jobId);
  await uow.recordAudit(actor.id, "retry-job", jobId);
}
