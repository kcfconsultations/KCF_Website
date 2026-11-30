export type RenderedEmail = {
  subject: string;
  text: string;
  html?: string;
};

const MAX_SUBJECT_LENGTH = 240;
const KCF_LOGO_URL = "https://kcfkiit.in/kcf-logo.png";

function sanitizeSubjectFragment(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export function buildBoundedSubject(
  prefix: string,
  dynamicPart: string,
  suffix = "",
): string {
  const cleanDynamic = sanitizeSubjectFragment(dynamicPart);
  const full = `${prefix}${cleanDynamic}${suffix}`;
  if (full.length <= MAX_SUBJECT_LENGTH) return full;
  const available = MAX_SUBJECT_LENGTH - prefix.length - suffix.length - 1;
  if (available <= 0) {
    return `${prefix}${suffix}`.slice(0, MAX_SUBJECT_LENGTH);
  }
  return `${prefix}${cleanDynamic.slice(0, available).trimEnd()}…${suffix}`;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeHttpUrl(url: string): string {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return "https://kcfkiit.in";
}

function formatRoleLabel(role: string): string {
  const clean = role.trim();
  if (!clean) return "Editor";
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

type InviteHtmlOptions = {
  preheader: string;
  badge: string;
  heading: string;
  greeting: string;
  leadParagraphs: string[];
  actions: Array<{
    sectionLabel: string;
    buttonLabel: string;
    url: string;
    primary?: boolean;
  }>;
  invitedEmail: string;
  expiresAtUtc: string;
  expiryDetail: string;
  closingParagraph: string;
};

function renderInviteHtmlLayout(options: InviteHtmlOptions): string {
  const preheader = escapeHtml(options.preheader);
  const badge = escapeHtml(options.badge);
  const heading = escapeHtml(options.heading);
  const greeting = escapeHtml(options.greeting);
  const invitedEmail = escapeHtml(options.invitedEmail);
  const expiresAtUtc = escapeHtml(options.expiresAtUtc);
  const expiryDetail = escapeHtml(options.expiryDetail);
  const closingParagraph = escapeHtml(options.closingParagraph);

  const leadHtml = options.leadParagraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#27272a;">${escapeHtml(paragraph)}</p>`,
    )
    .join("\n");

  const actionsHtml = options.actions
    .map((action, index) => {
      const safeUrl = escapeHtml(safeHttpUrl(action.url));
      const sectionLabel = escapeHtml(action.sectionLabel);
      const buttonLabel = escapeHtml(action.buttonLabel);
      const isPrimary = action.primary !== false;
      const buttonBg = isPrimary ? "#dc2626" : "#18181b";
      const topGap = index === 0 ? "0" : "16px";

      return `<tr>
  <td style="padding:${topGap} 0 0 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:10px;">
      <tr>
        <td style="padding:18px 20px;">
          <p style="margin:0 0 10px 0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#71717a;">${sectionLabel}</p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td align="center" style="border-radius:8px;background-color:${buttonBg};">
                <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${buttonLabel}</a>
              </td>
            </tr>
          </table>
          <p style="margin:10px 0 0 0;font-size:12px;line-height:1.5;color:#52525b;word-break:break-all;">Direct link: <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#dc2626;text-decoration:underline;">${safeUrl}</a></p>
        </td>
      </tr>
    </table>
  </td>
</tr>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#f4f4f6;">${preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f4f6;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:14px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#09090b;padding:26px 32px;border-bottom:3px solid #dc2626;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td valign="middle" width="44" style="padding-right:14px;">
                    <img src="${KCF_LOGO_URL}" alt="KCF" width="38" height="38" style="display:block;border:0;outline:none;text-decoration:none;width:38px;height:38px;object-fit:contain;" />
                  </td>
                  <td valign="middle">
                    <p style="margin:0;font-size:16px;font-weight:700;letter-spacing:0.04em;color:#ffffff;">KCF CONSULTING</p>
                    <p style="margin:3px 0 0 0;font-size:12px;letter-spacing:0.06em;color:#a1a1aa;">Katalyst Consulting Forum &middot; KIIT-DU</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:32px 32px 28px 32px;">
              <p style="margin:0 0 10px 0;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#dc2626;">${badge}</p>
              <h1 style="margin:0 0 20px 0;font-size:22px;line-height:1.3;font-weight:700;color:#09090b;">${heading}</h1>
              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#18181b;font-weight:600;">${greeting}</p>
              ${leadHtml}
              <!-- Action Cards -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0;">
                ${actionsHtml}
              </table>
              <!-- Sign-in Account & Expiry Notice -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px 0;background-color:#fef2f2;border:1px solid #fecaca;border-left:4px solid #dc2626;border-radius:8px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <p style="margin:0 0 6px 0;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#991b1b;">Required Google Sign-In Account</p>
                    <p style="margin:0 0 10px 0;font-size:15px;font-weight:700;color:#09090b;word-break:break-all;">${invitedEmail}</p>
                    <p style="margin:0;font-size:13px;line-height:1.55;color:#52525b;"><strong>Expires:</strong> ${expiresAtUtc}<br />${expiryDetail}</p>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 22px 0;font-size:14px;line-height:1.65;color:#3f3f46;">${closingParagraph}</p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#18181b;">
                Regards,<br />
                <strong>KCF Consulting</strong><br />
                <span style="color:#52525b;">Katalyst Consulting Forum</span><br />
                <span style="color:#71717a;">KIIT-DU</span>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#fafafa;border-top:1px solid #e4e4e7;padding:18px 32px;">
              <p style="margin:0;font-size:12px;line-height:1.55;color:#71717a;">If you were not expecting this invitation, you may ignore this email.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// EMAIL 1 — NEW INQUIRY ALERT (Plain text)
export function buildInquiryAdminEmail(input: {
  name: string;
  email: string;
  organization: string | null;
  audience: string;
  submittedAt: Date;
  message: string;
  adminAppUrl: string;
}): RenderedEmail {
  const organization = input.organization?.trim() || "Not provided";
  const submittedUtc = input.submittedAt.toUTCString();
  const inquiriesUrl = `${input.adminAppUrl.replace(/\/$/, "")}/inquiries`;

  return {
    subject: "New KCF connection request",
    text: [
      "Dear KCF Team,",
      "",
      "A new connection request has been submitted through the KCF website. Please review the enquiry details and the message shared by the visitor below, then take the appropriate follow-up action.",
      "",
      "ENQUIRY DETAILS",
      `Name: ${input.name}`,
      `Email: ${input.email}`,
      `Organization: ${organization}`,
      `Audience: ${input.audience}`,
      `Submitted: ${submittedUtc}`,
      "",
      "MESSAGE",
      input.message,
      "",
      "Please review and manage this request through the Admin Panel:",
      inquiriesUrl,
      "",
      "You may reply directly to this email to contact the requester. Kindly ensure that the enquiry is directed to the relevant team member for a timely response.",
      "",
      "Regards,",
      "KCF Consulting",
      "Katalyst Consulting Forum",
      "KIIT-DU",
    ].join("\n"),
  };
}

// EMAIL 2 — INQUIRY CONFIRMATION (Plain text, static body)
export function buildInquiryVisitorEmail(): RenderedEmail {
  return {
    subject: "KCF has received your message",
    text: [
      "Dear Visitor,",
      "",
      "Thank you for reaching out to KCF (Katalyst Consulting Forum).",
      "",
      "We are pleased to confirm that your message has been successfully received. Our team appreciates your interest in connecting with us and will review the information you have shared.",
      "",
      "If your enquiry requires further discussion or clarification, the concerned team member will get in touch with you using the contact details provided in your submission.",
      "",
      "Thank you once again for considering KCF. We look forward to staying connected.",
      "",
      "Regards,",
      "Team KCF",
      "Katalyst Consulting Forum",
      "KIIT-DU",
    ].join("\n"),
  };
}

// EMAIL 3 — MEMBER WORKSPACE INVITATION (Professional HTML + plain-text fallback)
export function buildMemberInviteEmail(input: {
  email: string;
  expiresAt: Date;
  taskWorkspaceUrl: string;
}): RenderedEmail {
  const expiresAtUtc = input.expiresAt.toUTCString();

  const text = [
    "Dear KCF Member,",
    "",
    "Welcome to KCF (Katalyst Consulting Forum).",
    "",
    "You have been invited to join the official KCF Task Workspace as a member. This workspace will serve as the central platform for viewing responsibilities assigned to you, keeping track of ongoing tasks, and submitting completed work.",
    "",
    "ACCESS THE TASK WORKSPACE",
    input.taskWorkspaceUrl,
    "",
    "To access your account, please sign in with Google using exactly this email address:",
    input.email,
    "",
    `Please note that this invitation expires on ${expiresAtUtc}. Kindly accept the invitation before it expires. Access will remain available only while the invitation is active and will be associated with the email address mentioned above.`,
    "",
    "We encourage you to check the workspace regularly for new assignments and updates. We look forward to your active participation and contribution to KCF's initiatives.",
    "",
    "Regards,",
    "KCF Consulting",
    "Katalyst Consulting Forum",
    "KIIT-DU",
    "",
    "If you were not expecting this invitation, you may ignore this email.",
  ].join("\n");

  const html = renderInviteHtmlLayout({
    preheader:
      "You have been invited to join the official KCF Task Workspace as a member.",
    badge: "Member Workspace Invitation",
    heading: "Welcome to the KCF Task Workspace",
    greeting: "Dear KCF Member,",
    leadParagraphs: [
      "Welcome to KCF (Katalyst Consulting Forum).",
      "You have been invited to join the official KCF Task Workspace as a member. This workspace will serve as the central platform for viewing responsibilities assigned to you, keeping track of ongoing tasks, and submitting completed work.",
    ],
    actions: [
      {
        sectionLabel: "Access the Task Workspace",
        buttonLabel: "Open Task Workspace",
        url: input.taskWorkspaceUrl,
        primary: true,
      },
    ],
    invitedEmail: input.email,
    expiresAtUtc,
    expiryDetail:
      "Kindly accept the invitation before it expires. Access will remain available only while the invitation is active and will be associated with the email address above.",
    closingParagraph:
      "We encourage you to check the workspace regularly for new assignments and updates. We look forward to your active participation and contribution to KCF's initiatives.",
  });

  return {
    subject: "You are invited to the KCF Task Workspace",
    text,
    html,
  };
}

// EMAIL 4 — ADMIN / EDITOR WORKSPACE INVITATION (Professional HTML + plain-text fallback)
export function buildAdminInviteEmail(input: {
  email: string;
  role: string;
  expiresAt: Date;
  adminAppUrl: string;
  taskWorkspaceUrl: string;
}): RenderedEmail {
  const roleLabel = formatRoleLabel(input.role);
  const expiresAtUtc = input.expiresAt.toUTCString();

  const text = [
    `Dear ${roleLabel},`,
    "",
    `You have been invited to KCF (Katalyst Consulting Forum) with ${roleLabel} access. This role provides the permissions required to support the administration and ongoing management of the KCF website and member workspace.`,
    "",
    "The relevant access links are provided below:",
    "",
    "ADMIN PANEL",
    input.adminAppUrl,
    "",
    "TASK WORKSPACE",
    input.taskWorkspaceUrl,
    "",
    "Please sign in with Google using exactly this email address:",
    input.email,
    "",
    `This invitation expires on ${expiresAtUtc}. Kindly accept it before the expiry time to activate your access. Please ensure that you use the same Google email address to which this invitation was sent.`,
    "",
    "We appreciate your support in maintaining and strengthening KCF's operations. Please use the access granted in accordance with your assigned responsibilities.",
    "",
    "Regards,",
    "KCF Consulting",
    "Katalyst Consulting Forum",
    "KIIT-DU",
    "",
    "If you were not expecting this invitation, you may ignore this email.",
  ].join("\n");

  const html = renderInviteHtmlLayout({
    preheader: `You have been invited to KCF Consulting with ${roleLabel} access.`,
    badge: `${roleLabel} Administration Invitation`,
    heading: `You're invited with ${roleLabel} access`,
    greeting: `Dear ${roleLabel},`,
    leadParagraphs: [
      `You have been invited to KCF (Katalyst Consulting Forum) with ${roleLabel} access. This role provides the permissions required to support the administration and ongoing management of the KCF website and member workspace.`,
      "The relevant access links are provided below:",
    ],
    actions: [
      {
        sectionLabel: "Admin Panel",
        buttonLabel: "Open Admin Panel",
        url: input.adminAppUrl,
        primary: true,
      },
      {
        sectionLabel: "Task Workspace",
        buttonLabel: "Open Task Workspace",
        url: input.taskWorkspaceUrl,
        primary: false,
      },
    ],
    invitedEmail: input.email,
    expiresAtUtc,
    expiryDetail:
      "Kindly accept this invitation before the expiry time to activate your access. Please ensure that you sign in with the exact Google email address above.",
    closingParagraph:
      "We appreciate your support in maintaining and strengthening KCF's operations. Please use the access granted in accordance with your assigned responsibilities.",
  });

  return {
    subject: "You are invited to KCF administration",
    text,
    html,
  };
}

// EMAIL 5 — NEW TASK ASSIGNED (Plain text)
export function buildTaskAssignedEmail(input: {
  recipientName: string | null;
  recipientEmail: string;
  title: string;
  maxPoints: number;
  autoAwardPoints: boolean;
  deadline: Date;
  taskWorkspaceUrl: string;
}): RenderedEmail {
  const greetingName = input.recipientName?.trim() || input.recipientEmail;
  const modeLabel = input.autoAwardPoints
    ? "Instant point allocation (when submitted on time)"
    : "Evaluatory review after submission";
  const deadlineUtc = input.deadline.toUTCString();
  const myTasksUrl = `${input.taskWorkspaceUrl.replace(/\/$/, "")}/my-tasks`;

  return {
    subject: buildBoundedSubject("New KCF task assigned: ", input.title),
    text: [
      `Hello ${greetingName},`,
      "",
      "A new task has been assigned to you through the KCF member workspace. Please review the task information and instructions carefully so that you can plan and complete the work within the given timeline.",
      "",
      "TASK DETAILS",
      `Task: ${input.title}`,
      `Max points: ${input.maxPoints}`,
      `Completion mode: ${modeLabel}`,
      `Deadline: ${deadlineUtc}`,
      "",
      "You can access the task, review its requirements, and submit your work through the link below:",
      "",
      "VIEW AND COMPLETE YOUR TASK",
      myTasksUrl,
      "",
      "Please make sure that your submission follows the task requirements and is completed before the stated deadline. If you have any questions or need clarification, kindly contact the concerned coordinator through the appropriate KCF communication channel.",
      "",
      "We look forward to your contribution.",
      "",
      "Regards,",
      "KCF Consulting",
      "Katalyst Consulting Forum",
      "KIIT-DU",
    ].join("\n"),
  };
}

// EMAIL 6 — TASK EVALUATED & APPROVED (Plain text; omits FEEDBACK block if empty)
export function buildTaskEvaluatedEmail(input: {
  recipientName: string | null;
  recipientEmail: string;
  title: string;
  awardedPoints: number;
  maxPoints: number;
  feedback: string | null;
  taskWorkspaceUrl: string;
}): RenderedEmail {
  const greetingName = input.recipientName?.trim() || input.recipientEmail;
  const feedback = input.feedback?.trim() || "";
  const myTasksUrl = `${input.taskWorkspaceUrl.replace(/\/$/, "")}/my-tasks`;

  const lines = [
    `Hello ${greetingName},`,
    "",
    `Thank you for completing and submitting your work for "${input.title}".`,
    "",
    "Your submission has been reviewed by the concerned coordinator, and the evaluation has been completed. The outcome is provided below for your reference.",
    "",
    "EVALUATION SUMMARY",
    `Task: ${input.title}`,
    `Points awarded: ${input.awardedPoints} / ${input.maxPoints}`,
  ];

  if (feedback) {
    lines.push("", "FEEDBACK", feedback);
  }

  lines.push(
    "",
    "You can visit your workspace to view the task status and keep track of your other assignments:",
    myTasksUrl,
    "",
    "We appreciate the time and effort you have invested in completing this task. We encourage you to take the feedback into consideration and continue participating in KCF's activities and learning opportunities.",
    "",
    "Regards,",
    "KCF Consulting",
    "Katalyst Consulting Forum",
    "KIIT-DU",
  );

  return {
    subject: buildBoundedSubject(
      "Task evaluated: ",
      input.title,
      ` (${input.awardedPoints}/${input.maxPoints} pts)`,
    ),
    text: lines.join("\n"),
  };
}

// EMAIL 7 — TASK REVISION REQUESTED (Plain text)
export function buildTaskRevisionEmail(input: {
  recipientName: string | null;
  recipientEmail: string;
  title: string;
  feedback: string;
  taskWorkspaceUrl: string;
}): RenderedEmail {
  const greetingName = input.recipientName?.trim() || input.recipientEmail;
  const myTasksUrl = `${input.taskWorkspaceUrl.replace(/\/$/, "")}/my-tasks`;

  return {
    subject: buildBoundedSubject("Revision requested: ", input.title),
    text: [
      `Hello ${greetingName},`,
      "",
      `Thank you for submitting your work for "${input.title}".`,
      "",
      "After reviewing the submission, the concerned coordinator has requested a revision before it can be approved. Please go through the feedback below carefully and make the necessary changes to your work.",
      "",
      "REVIEWER FEEDBACK",
      input.feedback,
      "",
      "Once you have addressed the points mentioned, please revisit your KCF Task Workspace and submit the revised version through the link below:",
      "",
      "UPDATE AND RESUBMIT YOUR TASK",
      myTasksUrl,
      "",
      "Please ensure that the revised submission addresses the feedback provided. If you need clarification on any of the requested changes, reach out to the concerned coordinator through the appropriate KCF communication channel.",
      "",
      "Thank you for your cooperation and continued effort.",
      "",
      "Regards,",
      "KCF Consulting",
      "Katalyst Consulting Forum",
      "KIIT-DU",
    ].join("\n"),
  };
}
