import { config } from "../../config/env.js";
import { cloudinary } from "../../integrations/cloudinary.js";
import {
  createGmailSender,
  MailDeliveryError,
  type MailMessage,
} from "../../integrations/gmail.js";
import { renderQrPngBuffer } from "../../shared/qr.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import {
  buildEventNominationInviteEmail,
  buildEventRegistrationEmail,
} from "../events/event-mail-templates.js";
import {
  buildAdminInviteEmail,
  buildInquiryAdminEmail,
  buildInquiryVisitorEmail,
  buildMemberInviteEmail,
  buildTaskAssignedEmail,
  buildTaskEvaluatedEmail,
  buildTaskRevisionEmail,
} from "./mail-templates.js";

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
    if (!["admin", "visitor"].includes(job.payload.target)) {
      throw new MailDeliveryError("Unknown inquiry email target", false);
    }
    const admin = job.payload.target === "admin";
    if (!admin) {
      const rendered = buildInquiryVisitorEmail();
      return sendMail({
        id: job.id,
        date: new Date(job.created_at),
        to: [inquiry.email],
        ...rendered,
      });
    }
    let recipients: string[] = [];
    if (config.INQUIRY_NOTIFICATION_EMAIL) {
      recipients = [config.INQUIRY_NOTIFICATION_EMAIL];
    } else {
      const connect = await uow.content.getPublishedSingleton<{
        notificationRecipients: string[];
      }>("connect-page");
      if (!connect) {
        throw new MailDeliveryError(
          "Publish Connect page settings before sending inquiry emails",
        );
      }
      recipients = connect.notificationRecipients;
    }
    const rendered = buildInquiryAdminEmail({
      name: inquiry.name,
      email: inquiry.email,
      organization: inquiry.organization,
      audience: inquiry.audience,
      submittedAt: new Date(inquiry.created_at),
      message: inquiry.message,
      adminAppUrl: config.ADMIN_APP_URL,
    });
    return sendMail({
      id: job.id,
      date: new Date(job.created_at),
      to: recipients,
      replyTo: inquiry.email,
      ...rendered,
    });
  } else if (job.type === "admin-invite-email") {
    const invite = await uow.jobs.findActiveInviteById(job.payload.inviteId);
    if (!invite) return;
    const isMemberOnly = invite.role === "member";
    const taskWorkspaceUrl = tasksAppUrl();
    const rendered = isMemberOnly
      ? buildMemberInviteEmail({
          email: invite.email,
          expiresAt: new Date(invite.expires_at),
          taskWorkspaceUrl,
        })
      : buildAdminInviteEmail({
          email: invite.email,
          role: invite.role,
          expiresAt: new Date(invite.expires_at),
          adminAppUrl: config.ADMIN_APP_URL,
          taskWorkspaceUrl,
        });
    return sendMail({
      id: job.id,
      date: new Date(job.created_at),
      to: [invite.email],
      ...rendered,
    });
  } else if (job.type === "task-assigned-email") {
    const row = await uow.jobs.findAssignmentForAssignedEmail(
      job.payload.assignmentId,
    );
    if (!row || row.disabled || row.archived_at || row.status === "cancelled") {
      return;
    }
    const rendered = buildTaskAssignedEmail({
      recipientName: row.name,
      recipientEmail: row.email,
      title: row.title,
      maxPoints: row.max_points,
      autoAwardPoints: row.auto_award_points,
      deadline: new Date(row.deadline),
      taskWorkspaceUrl: tasksAppUrl(),
    });
    return sendMail({
      id: job.id,
      date: new Date(job.created_at),
      to: [row.email],
      ...rendered,
    });
  } else if (job.type === "task-reviewed-email") {
    const row = await uow.jobs.findAssignmentForReviewedEmail(
      job.payload.assignmentId,
    );
    if (!row || row.disabled) return;
    const approved = row.status === "completed";
    const revision = row.status === "revision_requested";
    if (!approved && !revision) return;
    const rendered = approved
      ? buildTaskEvaluatedEmail({
          recipientName: row.name,
          recipientEmail: row.email,
          title: row.title,
          awardedPoints: row.awarded_points ?? 0,
          maxPoints: row.max_points,
          feedback: row.evaluation_feedback,
          taskWorkspaceUrl: tasksAppUrl(),
        })
      : buildTaskRevisionEmail({
          recipientName: row.name,
          recipientEmail: row.email,
          title: row.title,
          feedback: row.evaluation_feedback ?? "",
          taskWorkspaceUrl: tasksAppUrl(),
        });
    return sendMail({
      id: job.id,
      date: new Date(job.created_at),
      to: [row.email],
      ...rendered,
    });
  } else if (job.type === "event-registration-email") {
    const reg = await uow.events.findRegistrationById(
      job.payload.registrationId,
    );
    if (!reg) return;
    const qrCid = `event-qr-${reg.shortCode.toLowerCase()}@kcfkiit.in`;
    const qrPng = renderQrPngBuffer(reg.qrToken);
    const rendered = buildEventRegistrationEmail({
      campaignTitle: job.payload.campaignTitle || "KCF Recruitment 2026",
      fullName: reg.fullName,
      rollNo: reg.rollNo,
      domain: reg.domain,
      yearOfStudy: reg.yearOfStudy,
      shortCode: reg.shortCode,
      qrCid,
    });
    return sendMail({
      id: job.id,
      date: new Date(job.created_at),
      to: [reg.email],
      ...rendered,
      attachments: [
        {
          cid: qrCid,
          filename: `${reg.shortCode}-pass.png`,
          contentType: "image/png",
          content: qrPng,
        },
      ],
    });
  } else if (job.type === "event-nomination-invite-email") {
    const reg = await uow.events.findRegistrationById(
      job.payload.registrationId,
    );
    if (!reg) return;
    const rendered = buildEventNominationInviteEmail({
      campaignTitle: job.payload.campaignTitle || "KCF Recruitment 2026",
      fullName: reg.fullName,
      domain: reg.domain,
      shortCode: reg.shortCode,
      subject: job.payload.subject || "Welcome to KCF KIIT",
      message: job.payload.message || "Congratulations on your selection!",
    });
    return sendMail({
      id: job.id,
      date: new Date(job.created_at),
      to: [reg.email],
      ...rendered,
    });
  } else {
    throw new Error("Unknown outbox job");
  }
}
