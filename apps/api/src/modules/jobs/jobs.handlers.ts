import { config } from "../../config/env.js";
import { cloudinary } from "../../integrations/cloudinary.js";
import {
  createGmailSender,
  MailDeliveryError,
  type MailMessage,
} from "../../integrations/gmail.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";

const sendGmail = createGmailSender(config);
export type SendMail = (message: MailMessage) => Promise<string>;

export function tasksAppUrl() {
  const adminUrl = new URL(config.ADMIN_APP_URL);
  return `${adminUrl.origin}/tasks`;
}

export async function deliverJob(
  store: StoreInput,
  job: any,
  sendMail: SendMail = sendGmail,
) {
  const uow = resolveUnitOfWork(store);

  if (job.payload.demo) {
    throw new Error("Demo jobs cannot send real deliveries");
  }
  if (
    job.type === "media-delete" &&
    job.payload.publicId?.startsWith("demo-local/")
  ) {
    return;
  }
  if (job.type === "deploy") {
    if (!config.CLOUDFLARE_DEPLOY_HOOK) {
      throw new Error("Deploy hook is not configured");
    }
    const response = await fetch(config.CLOUDFLARE_DEPLOY_HOOK, {
      method: "POST",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Deploy provider failed");
  } else if (job.type === "media-delete") {
    if (!config.CLOUDINARY_API_SECRET) {
      throw new Error("Media provider is not configured");
    }
    await cloudinary.uploader.destroy(job.payload.publicId, {
      invalidate: true,
    });
  } else if (job.type === "inquiry-email") {
    const inquiry = await uow.jobs.findInquiryById(job.payload.inquiryId);
    if (!inquiry) return;
    const connect = await uow.content.getPublishedSingleton<{
      notificationRecipients: string[];
      confirmation: string;
    }>("connect-page");
    if (!connect) {
      throw new MailDeliveryError(
        "Publish Connect page settings before sending inquiry emails",
      );
    }
    if (!["admin", "visitor"].includes(job.payload.target)) {
      throw new MailDeliveryError("Unknown inquiry email target", false);
    }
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
    const invite = await uow.jobs.findActiveInviteById(job.payload.inviteId);
    if (!invite) return;
    const isMemberOnly = invite.role === "member";
    const taskWorkspaceUrl = tasksAppUrl();
    return sendMail({
      id: job.id,
      date: new Date(job.created_at),
      to: [invite.email],
      subject: isMemberOnly
        ? "You are invited to the KCF Task Workspace"
        : "You are invited to KCF administration",
      text: isMemberOnly
        ? `You have been invited to KCF Consulting as a member.\n\nOpen the Task Workspace: ${taskWorkspaceUrl}\n\nSign in with Google using exactly this email address: ${invite.email}\n\nThis invitation expires on ${new Date(invite.expires_at).toUTCString()}. Access is available only while the invitation remains active.\n\nIf you were not expecting this invitation, you can ignore this email.`
        : `You have been invited to KCF Consulting as an ${invite.role}.\n\nOpen ${config.ADMIN_APP_URL}\nTask Workspace: ${taskWorkspaceUrl}\n\nSign in with Google using exactly this email address: ${invite.email}\n\nThis invitation expires on ${new Date(invite.expires_at).toUTCString()}. Access is available only while the invitation remains active.\n\nIf you were not expecting this invitation, you can ignore this email.`,
    });
  } else if (job.type === "task-assigned-email") {
    const row = await uow.jobs.findAssignmentForAssignedEmail(
      job.payload.assignmentId,
    );
    if (!row || row.disabled || row.archived_at || row.status === "cancelled") {
      return;
    }
    const modeLabel = row.auto_award_points
      ? "Instant point allocation (when submitted on time)"
      : "Evaluatory review after submission";
    return sendMail({
      id: job.id,
      date: new Date(job.created_at),
      to: [row.email],
      subject: `New KCF task assigned: ${row.title}`,
      text: `Hello ${row.name || row.email},\n\nA new task has been assigned to you in KCF Consulting.\n\nTask: ${row.title}\nMax points: ${row.max_points}\nCompletion mode: ${modeLabel}\nDeadline: ${new Date(row.deadline).toUTCString()}\n\nView and complete this task: ${tasksAppUrl()}/my-tasks`,
    });
  } else if (job.type === "task-reviewed-email") {
    const row = await uow.jobs.findAssignmentForReviewedEmail(
      job.payload.assignmentId,
    );
    if (!row || row.disabled) return;
    const approved = row.status === "completed";
    const revision = row.status === "revision_requested";
    if (!approved && !revision) return;
    return sendMail({
      id: job.id,
      date: new Date(job.created_at),
      to: [row.email],
      subject: approved
        ? `Task evaluated: ${row.title} (${row.awarded_points}/${row.max_points} pts)`
        : `Revision requested: ${row.title}`,
      text: approved
        ? `Hello ${row.name || row.email},\n\nYour submission for "${row.title}" has been evaluated.\n\nPoints awarded: ${row.awarded_points} / ${row.max_points}\n${row.evaluation_feedback ? `\nFeedback:\n${row.evaluation_feedback}\n` : ""}\nView your workspace: ${tasksAppUrl()}/my-tasks`
        : `Hello ${row.name || row.email},\n\nA revision was requested on your submission for "${row.title}".\n\nFeedback:\n${row.evaluation_feedback}\n\nUpdate and resubmit in your workspace: ${tasksAppUrl()}/my-tasks`,
    });
  } else {
    throw new Error("Unknown outbox job");
  }
}
