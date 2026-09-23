import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createGmailSender,
  encodeMessage,
  MailDeliveryError,
  type MailMessage,
} from "../apps/api/src/integrations/gmail.js";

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
