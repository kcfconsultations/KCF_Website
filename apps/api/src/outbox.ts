import { Resend } from "resend";
import { type Database, enqueue } from "../../../packages/db/src/index.js";
import { published } from "./content.js";
import { cloudinary } from "./media.js";
import { config } from "./config.js";
export async function deliverJob(db: Database, job: any) {
  if (job.payload.demo)
    throw new Error("Demo jobs cannot send real deliveries");
  if (
    job.type === "media-delete" &&
    job.payload.publicId?.startsWith("demo-local/")
  )
    return;
  if (job.type === "deploy") {
    if (!config.CLOUDFLARE_DEPLOY_HOOK)
      throw new Error("Deploy hook is not configured");
    const r = await fetch(config.CLOUDFLARE_DEPLOY_HOOK, {
      method: "POST",
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error("Deploy provider failed");
  } else if (job.type === "media-delete") {
    if (!config.CLOUDINARY_API_SECRET)
      throw new Error("Media provider is not configured");
    await cloudinary.uploader.destroy(job.payload.publicId, {
      invalidate: true,
    });
  } else if (job.type === "inquiry-email") {
    const inquiry = (
      await db.query("SELECT * FROM inquiries WHERE id=$1", [
        job.payload.inquiryId,
      ])
    ).rows[0];
    if (!inquiry) return;
    if (!config.RESEND_API_KEY || !config.EMAIL_FROM)
      throw new Error("Email provider is not configured");
    const connect = (await published(db, "connect-page"))[0]?.payload;
    const resend = new Resend(config.RESEND_API_KEY);
    const admin = job.payload.target === "admin";
    const result = await resend.emails.send(
      {
        from: config.EMAIL_FROM,
        to: admin ? connect.notificationRecipients : [inquiry.email],
        replyTo: admin ? inquiry.email : undefined,
        subject: admin ? "New KCF inquiry" : "KCF has received your message",
        text: admin
          ? `${inquiry.name} <${inquiry.email}>\n${inquiry.organization}\n${inquiry.audience}\n\n${inquiry.message}`
          : connect.confirmation,
      },
      { idempotencyKey: job.id },
    );
    if (result.error) throw new Error("Email provider rejected delivery");
  } else throw new Error("Unknown outbox job");
}
export async function runOutboxOnce(
  db: Database,
  deliver = (job: any) => deliverJob(db, job),
) {
  const job = await db.transaction(async (c) => {
    const r = (
      await c.query(
        "SELECT * FROM outbox_jobs WHERE (status='pending' AND available_at<=now()) OR (status='processing' AND locked_at<now()-interval '5 minutes') ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1",
      )
    ).rows[0];
    if (!r) return null;
    return (
      await c.query(
        "UPDATE outbox_jobs SET status='processing',locked_at=now(),attempts=attempts+1 WHERE id=$1 RETURNING *",
        [r.id],
      )
    ).rows[0];
  });
  if (!job) return false;
  try {
    await deliver(job);
    await db.query(
      "UPDATE outbox_jobs SET status='done',last_error=NULL WHERE id=$1 AND attempts=$2",
      [job.id, job.attempts],
    );
  } catch {
    await db.query(
      "UPDATE outbox_jobs SET status=$2,last_error='Delivery failed; check provider configuration or availability',available_at=now()+$3*interval '1 second' WHERE id=$1 AND attempts=$4",
      [
        job.id,
        job.attempts >= 8 ? "failed" : "pending",
        Math.min(3600, 30 * 2 ** job.attempts),
        job.attempts,
      ],
    );
  }
  return true;
}
export async function cleanup(db: Database) {
  await db.transaction(async (c) => {
    await c.query(
      "DELETE FROM outbox_jobs WHERE payload->>'inquiryId' IN (SELECT id::text FROM inquiries WHERE created_at<now()-interval '12 months')",
    );
    await c.query(
      "DELETE FROM inquiries WHERE created_at<now()-interval '12 months'",
    );
    await c.query("DELETE FROM rate_limits WHERE expires_at<now()");
    await c.query(
      "DELETE FROM outbox_jobs WHERE status='done' AND created_at<now()-interval '30 days'",
    );
    const abandoned = (
      await c.query(
        "UPDATE media_assets SET deleted_at=now(),status='deleted' WHERE status='pending' AND created_at<now()-interval '1 day' RETURNING public_id",
      )
    ).rows;
    for (const row of abandoned)
      await enqueue(c, "media-delete", { publicId: row.public_id });
  });
}
