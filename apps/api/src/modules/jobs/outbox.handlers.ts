import type { Database } from "../../../../../packages/db/src/index.js";
import { config } from "../../config/env.js";
import { cloudinary } from "../../integrations/cloudinary.js";
import {
  createGmailSender,
  MailDeliveryError,
  type MailMessage,
} from "../../integrations/gmail.js";
import { published } from "../content/content.service.js";

const sendGmail = createGmailSender(config);
type SendMail = (message: MailMessage) => Promise<string>;

export async function deliverJob(
  db: Database,
  job: any,
  sendMail: SendMail = sendGmail,
) {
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
    const response = await fetch(config.CLOUDFLARE_DEPLOY_HOOK, {
      method: "POST",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Deploy provider failed");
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
    const connect = (await published(db, "connect-page"))[0]?.payload;
    if (!connect)
      throw new MailDeliveryError(
        "Publish Connect page settings before sending inquiry emails",
      );
    if (!["admin", "visitor"].includes(job.payload.target))
      throw new MailDeliveryError("Unknown inquiry email target", false);
    const admin = job.payload.target === "admin";
    return sendMail({
      id: job.id,
      date: new Date(job.created_at),
      to: admin
        ? config.INQUIRY_NOTIFICATION_EMAIL
          ? [config.INQUIRY_NOTIFICATION_EMAIL]
          : connect.notificationRecipients
        : [inquiry.email],
      replyTo: admin ? inquiry.email : undefined,
      subject: admin
        ? "New KCF connection request"
        : "KCF has received your message",
      text: admin
        ? `A new connection request has been submitted.\n\nName: ${inquiry.name}\nEmail: ${inquiry.email}\nOrganization: ${inquiry.organization || "Not provided"}\nAudience: ${inquiry.audience}\nSubmitted: ${new Date(inquiry.created_at).toUTCString()}\n\n${inquiry.message}\n\nManage this request: ${config.ADMIN_APP_URL.replace(/\/$/, "")}/inquiries\n\nReply to this email to contact the requester.`
        : connect.confirmation,
    });
  } else if (job.type === "admin-invite-email") {
    const invite = (
      await db.query(
        "SELECT * FROM admin_invites WHERE id=$1 AND accepted_at IS NULL AND expires_at>now()",
        [job.payload.inviteId],
      )
    ).rows[0];
    if (!invite) return;
    return sendMail({
      id: job.id,
      date: new Date(job.created_at),
      to: [invite.email],
      subject: "You are invited to KCF administration",
      text: `You have been invited to KCF Consulting as an ${invite.role}.\n\nOpen ${config.ADMIN_APP_URL}\n\nSign in with Google using exactly this email address: ${invite.email}\n\nThis invitation expires on ${new Date(invite.expires_at).toUTCString()}. Access is available only while the invitation remains active.\n\nIf you were not expecting this invitation, you can ignore this email.`,
    });
  } else throw new Error("Unknown outbox job");
}
