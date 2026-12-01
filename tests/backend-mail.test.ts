import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createGmailSender,
  encodeMessage,
  MailDeliveryError,
  type MailMessage,
} from "../apps/api/src/integrations/gmail.js";
import {
  buildAdminInviteEmail,
  buildBoundedSubject,
  buildInquiryAdminEmail,
  buildInquiryVisitorEmail,
  buildMemberInviteEmail,
  buildTaskAssignedEmail,
  buildTaskEvaluatedEmail,
  buildTaskRevisionEmail,
  escapeHtml,
} from "../apps/api/src/modules/jobs/mail-templates.js";
import { deliverJob } from "../apps/api/src/modules/jobs/jobs.handlers.js";
import type { UnitOfWork } from "../apps/api/src/uow.js";

const settings = {
  GMAIL_CLIENT_ID: "test-client",
  GMAIL_CLIENT_SECRET: "test-secret",
  GMAIL_REFRESH_TOKEN: "test-refresh",
  GMAIL_SENDER_EMAIL: "sender@example.com",
};
const mail: MailMessage = {
  id: "65f3f9be-31db-46a2-951b-2fd921ee2495",
  date: new Date("2026-09-22T10:00:00Z"),
  to: ["owner@example.com"],
  replyTo: "visitor@example.com",
  subject: "KCF invitation — स्वागत है 🌏",
  text: "Hello 🌏\nThis is an inquiry.\n" + "Long content ".repeat(100),
};
function mockHttp(replies: Response[]) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const request: typeof fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    const reply = replies.shift();
    assert.ok(reply, "Unexpected HTTP call");
    return reply;
  };
  return { request, calls };
}
const access = (token = "test-access", expires = 3600) =>
  Response.json({ access_token: token, expires_in: expires });

test("Gmail MIME round-trips Unicode, folds lines and keeps stable message identity", () => {
  const raw = encodeMessage(settings.GMAIL_SENDER_EMAIL, mail);
  assert.match(raw, /^[A-Za-z0-9_-]+$/);
  const mime = Buffer.from(raw, "base64url").toString();
  const [headers, body] = mime.split("\r\n\r\n");
  assert.match(headers, /From: KCF Consulting <sender@example.com>/);
  assert.match(headers, /To: owner@example.com/);
  assert.match(headers, /Reply-To: visitor@example.com/);
  assert.match(
    headers,
    /Message-ID: <kcf-65f3f9be-31db-46a2-951b-2fd921ee2495@example.com>/,
  );
  const subject = Array.from(
    headers.matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g),
    (m) => Buffer.from(m[1], "base64").toString(),
  ).join("");
  assert.equal(subject, mail.subject);
  assert.equal(
    Buffer.from(body, "base64").toString(),
    mail.text.replaceAll("\n", "\r\n"),
  );
  assert.ok(mime.split("\r\n").every((line) => line.length < 998));
  assert.equal(encodeMessage(settings.GMAIL_SENDER_EMAIL, mail), raw);
});

test("Gmail MIME rejects header injection before making any request", async () => {
  const mock = mockHttp([]);
  const send = createGmailSender(settings, mock.request);
  for (const invalid of [
    { ...mail, to: ["victim@example.com\r\nBcc: hidden@example.com"] },
    { ...mail, replyTo: "visitor@example.com\nBcc: hidden@example.com" },
    { ...mail, subject: "Hello\r\nBcc: hidden@example.com" },
    { ...mail, id: "test>\r\nBcc: hidden@example.com" },
    { ...mail, to: [] },
  ])
    await assert.rejects(
      () => send(invalid),
      (error: unknown) =>
        error instanceof MailDeliveryError && !error.retryable,
    );
  assert.equal(mock.calls.length, 0);
});

test("Gmail refreshes using sender credentials, caches access and sends only to the Gmail endpoint", async () => {
  const mock = mockHttp([
    access(),
    Response.json({ id: "sent-1" }),
    Response.json({ id: "sent-2" }),
  ]);
  const send = createGmailSender(settings, mock.request);
  assert.equal(await send(mail), "sent-1");
  assert.equal(await send(mail), "sent-2");
  assert.equal(mock.calls.length, 3);
  assert.equal(mock.calls[0].url, "https://oauth2.googleapis.com/token");
  const form = mock.calls[0].init!.body as URLSearchParams;
  assert.equal(form.get("client_id"), settings.GMAIL_CLIENT_ID);
  assert.equal(form.get("client_secret"), settings.GMAIL_CLIENT_SECRET);
  assert.equal(form.get("refresh_token"), settings.GMAIL_REFRESH_TOKEN);
  assert.equal(form.get("grant_type"), "refresh_token");
  assert.equal(
    mock.calls[1].url,
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
  );
  assert.equal(
    (mock.calls[1].init!.headers as Record<string, string>).Authorization,
    "Bearer test-access",
  );
  assert.equal(
    JSON.parse(mock.calls[1].init!.body as string).raw,
    encodeMessage(settings.GMAIL_SENDER_EMAIL, mail),
  );
});

test("an expired token refreshes and a rejected token is retried only once", async () => {
  const mock = mockHttp([
    access("old"),
    Response.json({}, { status: 401 }),
    access("new"),
    Response.json({ id: "sent" }),
  ]);
  assert.equal(await createGmailSender(settings, mock.request)(mail), "sent");
  assert.equal(mock.calls.length, 4);
  assert.equal(
    (mock.calls[3].init!.headers as Record<string, string>).Authorization,
    "Bearer new",
  );
  const rejected = mockHttp([
    access(),
    Response.json({}, { status: 401 }),
    access(),
    Response.json({}, { status: 401 }),
  ]);
  await assert.rejects(
    () => createGmailSender(settings, rejected.request)(mail),
    (e: unknown) => e instanceof MailDeliveryError && !e.retryable,
  );
  assert.equal(rejected.calls.length, 4);
  const expired = mockHttp([
    access("short-lived", 1),
    Response.json({ id: "one" }),
    access("fresh"),
    Response.json({ id: "two" }),
  ]);
  const send = createGmailSender(settings, expired.request);
  await send(mail);
  await send(mail);
  assert.equal(expired.calls.length, 4);
});

test("Gmail errors distinguish rate limits, transient outages and permanent failures without leaking response data", async () => {
  for (const [status, reason, retryable] of [
    [400, "badRequest", false],
    [403, "insufficientPermissions", false],
    [403, "userRateLimitExceeded", true],
    [403, "dailyLimitExceeded", true],
    [429, "rateLimitExceeded", true],
    [503, "backendError", true],
  ] as const) {
    const mock = mockHttp([
      access(),
      Response.json(
        { error: { message: "private body token", errors: [{ reason }] } },
        { status, headers: { "Retry-After": "300" } },
      ),
    ]);
    await assert.rejects(
      () => createGmailSender(settings, mock.request)(mail),
      (e: unknown) => {
        assert.ok(e instanceof MailDeliveryError);
        assert.equal(e.retryable, retryable);
        assert.equal(e.retryAfterSeconds, 300);
        assert.doesNotMatch(e.message, /private body token/);
        return true;
      },
    );
    assert.equal(
      mock.calls.length,
      2,
      "send failures must not be retried invisibly",
    );
  }
  const invalid = mockHttp([
    Response.json(
      { error: "invalid_grant", error_description: "private token" },
      { status: 400 },
    ),
  ]);
  await assert.rejects(
    () => createGmailSender(settings, invalid.request)(mail),
    (e: unknown) =>
      e instanceof MailDeliveryError &&
      !e.retryable &&
      !e.message.includes("private token"),
  );
});

test("network failures, missing configuration and uncertain acceptance are safely retryable", async () => {
  const offline: typeof fetch = async () => {
    throw new Error("secret network details");
  };
  await assert.rejects(
    () => createGmailSender(settings, offline)(mail),
    (e: unknown) =>
      e instanceof MailDeliveryError &&
      e.retryable &&
      !e.message.includes("secret"),
  );
  const mock = mockHttp([]);
  await assert.rejects(
    () =>
      createGmailSender(
        { ...settings, GMAIL_REFRESH_TOKEN: "" },
        mock.request,
      )(mail),
    /not configured/,
  );
  assert.equal(mock.calls.length, 0);
  const uncertain = mockHttp([access(), Response.json({})]);
  await assert.rejects(
    () => createGmailSender(settings, uncertain.request)(mail),
    (e: unknown) =>
      e instanceof MailDeliveryError &&
      e.retryable &&
      e.message.includes("uncertain"),
  );
});

function decodeQuotedPrintable(input: string): string {
  const unfolded = input.replace(/=\r\n/g, "");
  const bytes: number[] = [];
  for (let i = 0; i < unfolded.length; i++) {
    if (
      unfolded[i] === "=" &&
      i + 2 < unfolded.length &&
      /^[0-9A-Fa-f]{2}$/.test(unfolded.slice(i + 1, i + 3))
    ) {
      bytes.push(Number.parseInt(unfolded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(unfolded.charCodeAt(i));
    }
  }
  return Buffer.from(bytes).toString("utf8");
}

test("Gmail MIME encodes multipart/alternative with text fallback first and HTML second", () => {
  const htmlMail: MailMessage = {
    ...mail,
    subject: "You are invited to KCF administration",
    html: "<!doctype html><html><body><h1>Welcome 🌏</h1><p>Sign in now.</p></body></html>",
  };
  const raw = encodeMessage(settings.GMAIL_SENDER_EMAIL, htmlMail);
  assert.match(raw, /^[A-Za-z0-9_-]+$/);
  const mime = Buffer.from(raw, "base64url").toString();
  const boundary = `kcf-alt-${htmlMail.id}`;
  assert.match(
    mime,
    /Subject: You are invited to KCF administration\r\n/,
    "pure ASCII subjects must stay unencoded for deliverability",
  );
  assert.match(
    mime,
    new RegExp(`Content-Type: multipart/alternative; boundary="${boundary}"`),
  );
  assert.ok(mime.split("\r\n").every((line) => line.length < 998));

  const sections = mime.split(`--${boundary}`);
  // [0]=top headers, [1]=text/plain part, [2]=text/html part, [3]=closing "--\r\n"
  assert.equal(sections.length, 4);
  assert.match(
    sections[1],
    /Content-Type: text\/plain; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable/,
  );
  assert.match(
    sections[2],
    /Content-Type: text\/html; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable/,
  );
  assert.equal(sections[3].trim(), "--");

  const decodedText = decodeQuotedPrintable(
    sections[1].split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n\r\n$/, ""),
  );
  const decodedHtml = decodeQuotedPrintable(
    sections[2].split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n\r\n$/, ""),
  );
  assert.equal(decodedText, htmlMail.text.replaceAll("\n", "\r\n"));
  assert.equal(decodedHtml, htmlMail.html!.replaceAll("\n", "\r\n"));
  assert.equal(
    encodeMessage(settings.GMAIL_SENDER_EMAIL, htmlMail),
    raw,
    "multipart MIME encoding must remain deterministic",
  );
});

test("all 7 email templates match required copy, placeholders, HTML scope, and escaping", () => {
  const submittedAt = new Date("2026-11-30T10:15:00Z");
  const expiresAt = new Date("2026-12-07T10:15:00Z");
  const deadline = new Date("2026-12-05T18:30:00Z");

  // Email 1 — New Inquiry Alert (plain text only)
  const inquiryWithOrg = buildInquiryAdminEmail({
    name: "Aarav Mehta",
    email: "aarav@example.com",
    organization: "KIIT Entrepreneurship Cell",
    audience: "Partners",
    submittedAt,
    message: "We would like to partner on a consulting case workshop.",
    adminAppUrl: "https://kcfkiit.in/admin/",
  });
  assert.equal(inquiryWithOrg.subject, "New KCF connection request");
  assert.equal(inquiryWithOrg.html, undefined);
  assert.match(inquiryWithOrg.text, /^Dear KCF Team,/);
  assert.match(inquiryWithOrg.text, /Organization: KIIT Entrepreneurship Cell/);
  assert.match(
    inquiryWithOrg.text,
    /Submitted: Mon, 30 Nov 2026 10:15:00 GMT/,
  );
  assert.match(
    inquiryWithOrg.text,
    /https:\/\/kcfkiit\.in\/admin\/inquiries/,
  );
  assert.match(inquiryWithOrg.text, /Katalyst Consulting Forum\nKIIT-DU$/);

  const inquiryNoOrg = buildInquiryAdminEmail({
    name: "Riya",
    email: "riya@example.com",
    organization: "   ",
    audience: "Students",
    submittedAt,
    message: "How do I join KCF?",
    adminAppUrl: "https://kcfkiit.in/admin",
  });
  assert.match(inquiryNoOrg.text, /Organization: Not provided/);

  // Email 2 — Inquiry Confirmation (static plain text only)
  const visitorConfirm = buildInquiryVisitorEmail();
  assert.equal(visitorConfirm.subject, "KCF has received your message");
  assert.equal(visitorConfirm.html, undefined);
  assert.match(visitorConfirm.text, /^Dear Visitor,/);
  assert.match(visitorConfirm.text, /Team KCF\nKatalyst Consulting Forum\nKIIT-DU$/);

  // Email 3 — Member Workspace Invitation (HTML + plain-text fallback)
  const memberInvite = buildMemberInviteEmail({
    email: "member+qa@kiit.ac.in",
    expiresAt,
    taskWorkspaceUrl: "https://kcfkiit.in/tasks",
  });
  assert.equal(
    memberInvite.subject,
    "You are invited to the KCF Task Workspace",
  );
  assert.match(memberInvite.text, /^Dear KCF Member,/);
  assert.ok(memberInvite.text.includes("https://kcfkiit.in/tasks"));
  assert.ok(memberInvite.text.includes("member+qa@kiit.ac.in"));
  assert.ok(memberInvite.text.includes("Mon, 07 Dec 2026 10:15:00 GMT"));
  assert.ok(memberInvite.html);
  assert.match(memberInvite.html, /<!doctype html>/i);
  assert.ok(memberInvite.html.includes("https://kcfkiit.in/tasks"));
  assert.ok(memberInvite.html.includes("member+qa@kiit.ac.in"));
  assert.ok(memberInvite.html.includes("Open Task Workspace"));

  // Email 4 — Admin / Editor Invitation (HTML + plain-text fallback + HTML escaping)
  const editorInvite = buildAdminInviteEmail({
    email: "editor@kiit.ac.in",
    role: "editor",
    expiresAt,
    adminAppUrl: "https://kcfkiit.in/admin",
    taskWorkspaceUrl: "https://kcfkiit.in/tasks",
  });
  assert.equal(editorInvite.subject, "You are invited to KCF administration");
  assert.match(editorInvite.text, /^Dear Editor,/);
  assert.match(editorInvite.text, /with Editor access\./);
  assert.ok(editorInvite.text.includes("https://kcfkiit.in/admin"));
  assert.ok(editorInvite.text.includes("https://kcfkiit.in/tasks"));
  assert.ok(editorInvite.html);
  assert.ok(editorInvite.html.includes("Open Admin Panel"));
  assert.ok(editorInvite.html.includes("Open Task Workspace"));
  assert.ok(editorInvite.html.includes("editor@kiit.ac.in"));

  const xssInvite = buildAdminInviteEmail({
    email: '<script>alert("x")</script>@kiit.ac.in',
    role: "<b>owner</b>",
    expiresAt,
    adminAppUrl: "javascript:alert(1)",
    taskWorkspaceUrl: "https://kcfkiit.in/tasks",
  });
  assert.ok(xssInvite.html);
  assert.doesNotMatch(xssInvite.html, /<script>/);
  assert.doesNotMatch(xssInvite.html, /javascript:/i);
  assert.ok(xssInvite.html.includes(escapeHtml('<script>alert("x")</script>@kiit.ac.in')));

  // Email 5 — New Task Assigned (plain text only)
  const taskAssignedInstant = buildTaskAssignedEmail({
    recipientName: "",
    recipientEmail: "analyst@kiit.ac.in",
    title: "Q4 Telecom Market Sizing",
    maxPoints: 40,
    autoAwardPoints: true,
    deadline,
    taskWorkspaceUrl: "https://kcfkiit.in/tasks",
  });
  assert.equal(
    taskAssignedInstant.subject,
    "New KCF task assigned: Q4 Telecom Market Sizing",
  );
  assert.equal(taskAssignedInstant.html, undefined);
  assert.match(taskAssignedInstant.text, /^Hello analyst@kiit\.ac\.in,/);
  assert.match(
    taskAssignedInstant.text,
    /Completion mode: Instant point allocation \(when submitted on time\)/,
  );
  assert.ok(taskAssignedInstant.text.includes("https://kcfkiit.in/tasks/my-tasks"));

  const taskAssignedEval = buildTaskAssignedEmail({
    recipientName: "Ananya Sharma",
    recipientEmail: "ananya@kiit.ac.in",
    title: "FMCG Entry Deck",
    maxPoints: 60,
    autoAwardPoints: false,
    deadline,
    taskWorkspaceUrl: "https://kcfkiit.in/tasks",
  });
  assert.match(taskAssignedEval.text, /^Hello Ananya Sharma,/);
  assert.match(
    taskAssignedEval.text,
    /Completion mode: Evaluatory review after submission/,
  );

  // Email 6 — Task Evaluated & Approved (plain text only; optional feedback)
  const evaluatedWithFeedback = buildTaskEvaluatedEmail({
    recipientName: "Ananya Sharma",
    recipientEmail: "ananya@kiit.ac.in",
    title: "FMCG Entry Deck",
    awardedPoints: 55,
    maxPoints: 60,
    feedback: "Strong issue tree and clear financial sensitivity.",
    taskWorkspaceUrl: "https://kcfkiit.in/tasks",
  });
  assert.equal(
    evaluatedWithFeedback.subject,
    "Task evaluated: FMCG Entry Deck (55/60 pts)",
  );
  assert.equal(evaluatedWithFeedback.html, undefined);
  assert.match(
    evaluatedWithFeedback.text,
    /\nFEEDBACK\nStrong issue tree and clear financial sensitivity\.\n/,
  );

  const evaluatedNoFeedback = buildTaskEvaluatedEmail({
    recipientName: "Ananya Sharma",
    recipientEmail: "ananya@kiit.ac.in",
    title: "FMCG Entry Deck",
    awardedPoints: 60,
    maxPoints: 60,
    feedback: "   ",
    taskWorkspaceUrl: "https://kcfkiit.in/tasks",
  });
  assert.equal(evaluatedNoFeedback.html, undefined);
  assert.doesNotMatch(evaluatedNoFeedback.text, /\bFEEDBACK\b/);

  // Email 7 — Task Revision Requested (plain text only)
  const revisionMail = buildTaskRevisionEmail({
    recipientName: "Ananya Sharma",
    recipientEmail: "ananya@kiit.ac.in",
    title: "FMCG Entry Deck",
    feedback: "Please add unit-economics breakdown for Tier-2 cities.",
    taskWorkspaceUrl: "https://kcfkiit.in/tasks",
  });
  assert.equal(revisionMail.subject, "Revision requested: FMCG Entry Deck");
  assert.equal(revisionMail.html, undefined);
  assert.match(
    revisionMail.text,
    /\nREVIEWER FEEDBACK\nPlease add unit-economics breakdown for Tier-2 cities\.\n/,
  );
  assert.ok(revisionMail.text.includes("https://kcfkiit.in/tasks/my-tasks"));

  // Subject length & newline safety
  const bounded = buildBoundedSubject(
    "New KCF task assigned: ",
    "Long\r\nTitle ".repeat(40),
  );
  assert.ok(bounded.length <= 240);
  assert.doesNotMatch(bounded, /[\r\n]/);

  // Every rendered email must pass strict Gmail MIME encoding without error
  for (const [idx, rendered] of [
    inquiryWithOrg,
    visitorConfirm,
    memberInvite,
    editorInvite,
    taskAssignedInstant,
    evaluatedWithFeedback,
    evaluatedNoFeedback,
    revisionMail,
  ].entries()) {
    const encoded = encodeMessage(settings.GMAIL_SENDER_EMAIL, {
      id: `test-mail-${idx}`,
      date: submittedAt,
      to: ["review@example.com"],
      ...rendered,
    });
    assert.match(encoded, /^[A-Za-z0-9_-]+$/);
  }
});

test("deliverJob dispatches all 7 email variants, enforces HTML only on invites, and honors skip/guard rules", async () => {
  const createdAt = "2026-11-30T10:00:00Z";
  const inquiry = {
    id: "inq-1",
    name: "Priya Sen",
    email: "priya@example.com",
    organization: "",
    audience: "Partners",
    message: "Interested in a consulting collaboration.",
    created_at: createdAt,
  };
  const memberInvite = {
    id: "inv-member",
    email: "member@kiit.ac.in",
    role: "member",
    expires_at: "2026-12-07T10:00:00Z",
    accepted_at: null,
  };
  const ownerInvite = {
    id: "inv-owner",
    email: "owner@kiit.ac.in",
    role: "owner",
    expires_at: "2026-12-07T10:00:00Z",
    accepted_at: null,
  };
  const assignedRow = {
    id: "asg-1",
    status: "assigned",
    email: "analyst@kiit.ac.in",
    name: "Rohan Das",
    disabled: false,
    title: "Energy Transition Brief",
    deadline: "2026-12-05T18:00:00Z",
    max_points: 50,
    auto_award_points: false,
    archived_at: null,
  };
  const evaluatedRow = {
    id: "asg-2",
    status: "completed",
    awarded_points: 45,
    evaluation_feedback: "Well-structured market sizing.",
    email: "analyst@kiit.ac.in",
    name: "Rohan Das",
    disabled: false,
    title: "Energy Transition Brief",
    max_points: 50,
  };
  const revisionRow = {
    id: "asg-3",
    status: "revision_requested",
    awarded_points: null,
    evaluation_feedback: "Clarify assumptions in slide 4.",
    email: "analyst@kiit.ac.in",
    name: "Rohan Das",
    disabled: false,
    title: "Energy Transition Brief",
    max_points: 50,
  };

  let connectSettings: { notificationRecipients: string[] } | undefined = {
    notificationRecipients: ["kcf.consultations@gmail.com"],
  };

  const mockUow = {
    async recordAudit() {},
    async enqueueJob() {},
    async ping() {},
    async transaction<T>(fn: (tx: UnitOfWork) => Promise<T>) {
      return fn(mockUow);
    },
    content: {
      async getPublishedSingleton(type: string) {
        return type === "connect-page" ? connectSettings : undefined;
      },
    },
    jobs: {
      async findInquiryById(id: string) {
        return id === inquiry.id ? inquiry : undefined;
      },
      async findActiveInviteById(id: string) {
        if (id === memberInvite.id) return memberInvite;
        if (id === ownerInvite.id) return ownerInvite;
        return undefined;
      },
      async findAssignmentForAssignedEmail(id: string) {
        if (id === assignedRow.id) return assignedRow;
        if (id === "asg-disabled") return { ...assignedRow, disabled: true };
        if (id === "asg-cancelled") return { ...assignedRow, status: "cancelled" };
        return undefined;
      },
      async findAssignmentForReviewedEmail(id: string) {
        if (id === evaluatedRow.id) return evaluatedRow;
        if (id === revisionRow.id) return revisionRow;
        if (id === "asg-pending") return { ...evaluatedRow, status: "pending_evaluation" };
        return undefined;
      },
    },
  } as unknown as UnitOfWork;

  const sent: MailMessage[] = [];
  const capture = async (msg: MailMessage) => {
    sent.push(msg);
    // Ensure every delivered message encodes cleanly to valid MIME.
    encodeMessage(settings.GMAIL_SENDER_EMAIL, msg);
    return `gmail-${sent.length}`;
  };

  // 1. Inquiry admin notification (plain text, Reply-To set)
  await deliverJob(
    mockUow,
    { id: "job-1", type: "inquiry-email", created_at: createdAt, payload: { inquiryId: "inq-1", target: "admin" } },
    capture,
  );
  // 2. Inquiry visitor confirmation (plain text, static — works even if connect-page missing)
  connectSettings = undefined;
  await deliverJob(
    mockUow,
    { id: "job-2", type: "inquiry-email", created_at: createdAt, payload: { inquiryId: "inq-1", target: "visitor" } },
    capture,
  );
  // 3. Member invite (HTML + text fallback)
  await deliverJob(
    mockUow,
    { id: "job-3", type: "admin-invite-email", created_at: createdAt, payload: { inviteId: "inv-member" } },
    capture,
  );
  // 4. Owner/Admin invite (HTML + text fallback)
  await deliverJob(
    mockUow,
    { id: "job-4", type: "admin-invite-email", created_at: createdAt, payload: { inviteId: "inv-owner" } },
    capture,
  );
  // 5. Task assigned (plain text)
  await deliverJob(
    mockUow,
    { id: "job-5", type: "task-assigned-email", created_at: createdAt, payload: { assignmentId: "asg-1" } },
    capture,
  );
  // 6. Task evaluated (plain text)
  await deliverJob(
    mockUow,
    { id: "job-6", type: "task-reviewed-email", created_at: createdAt, payload: { assignmentId: "asg-2" } },
    capture,
  );
  // 7. Task revision requested (plain text)
  await deliverJob(
    mockUow,
    { id: "job-7", type: "task-reviewed-email", created_at: createdAt, payload: { assignmentId: "asg-3" } },
    capture,
  );

  assert.equal(sent.length, 7);
  // Only Emails 3 & 4 (indices 2 and 3) may have HTML
  assert.equal(sent[0].html, undefined);
  assert.equal(sent[0].replyTo, "priya@example.com");
  assert.equal(sent[1].html, undefined);
  assert.equal(sent[1].replyTo, undefined);
  assert.ok(sent[2].html && sent[2].text);
  assert.ok(sent[3].html && sent[3].text);
  assert.equal(sent[4].html, undefined);
  assert.equal(sent[5].html, undefined);
  assert.equal(sent[6].html, undefined);

  // Skip conditions must not send anything
  await deliverJob(
    mockUow,
    { id: "job-skip-1", type: "task-assigned-email", created_at: createdAt, payload: { assignmentId: "asg-disabled" } },
    capture,
  );
  await deliverJob(
    mockUow,
    { id: "job-skip-2", type: "task-assigned-email", created_at: createdAt, payload: { assignmentId: "asg-cancelled" } },
    capture,
  );
  await deliverJob(
    mockUow,
    { id: "job-skip-3", type: "task-reviewed-email", created_at: createdAt, payload: { assignmentId: "asg-pending" } },
    capture,
  );
  assert.equal(sent.length, 7);

  // Guard checks
  await assert.rejects(
    () =>
      deliverJob(
        mockUow,
        { id: "job-bad-target", type: "inquiry-email", created_at: createdAt, payload: { inquiryId: "inq-1", target: "other" } },
        capture,
      ),
    (e: unknown) => e instanceof MailDeliveryError && !e.retryable,
  );
  await assert.rejects(
    () =>
      deliverJob(
        mockUow,
        { id: "job-demo", type: "inquiry-email", created_at: createdAt, payload: { demo: true } },
        capture,
      ),
    /Demo jobs cannot/,
  );
});
