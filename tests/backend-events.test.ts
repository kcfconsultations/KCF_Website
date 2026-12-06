import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import request from "supertest";
import { createApp } from "../apps/api/src/app.node.js";
import {
  encodeMessage,
  type MailMessage,
} from "../apps/api/src/integrations/gmail.js";
import { deliverJob } from "../apps/api/src/modules/jobs/jobs.handlers.js";
import {
  EVENT_SESSION_COOKIE,
  sha256Hex,
} from "../apps/api/src/modules/events/event-auth.service.js";
import {
  createDatabase,
  HttpError,
  type Database,
} from "../apps/api/src/db/index.js";

const dbName = "kcf_events_test_" + randomUUID().replaceAll("-", "");
const baseUrl =
  process.env.TEST_DATABASE_URL ||
  "postgresql://kcf:local-development-only@localhost:5432/kcf";

const parsedBase = new URL(baseUrl);
if (!["localhost", "127.0.0.1", "::1"].includes(parsedBase.hostname)) {
  throw new Error(`Refusing to run tests against non-local host: ${parsedBase.hostname}`);
}

const adminPool = new pg.Pool({ connectionString: baseUrl });
const origin = "http://localhost:5173";

let db: Database;
let app: ReturnType<typeof createApp>;

const office = {
  id: "kcf-office-1",
  role: "office" as const,
  name: "KCF Office",
  email: "kcf.office@gmail.com",
};
const owner = {
  id: "club-owner-1",
  role: "owner" as const,
  name: "Siddharth Owner",
  email: "owner@kiit.ac.in",
};
const editor = {
  id: "lead-editor-1",
  role: "editor" as const,
  name: "Riya Lead",
  email: "lead@kiit.ac.in",
};
const member = {
  id: "proctor-member-1",
  role: "member" as const,
  name: "Aman Proctor",
  email: "proctor@kiit.ac.in",
};

before(async () => {
  await adminPool.query(`CREATE DATABASE "${dbName}"`);
  const url = new URL(baseUrl);
  url.pathname = "/" + dbName;
  const pool = new pg.Pool({ connectionString: url.href });
  await migrate(drizzle(pool), {
    migrationsFolder: fileURLToPath(
      new URL("../apps/api/db/migrations", import.meta.url),
    ),
  });
  await pool.end();
  db = createDatabase(url.href);

  for (const u of [office, owner, editor, member]) {
    await db.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", role, disabled)
       VALUES ($1, $2, $3, true, $4, false)`,
      [u.id, u.name, u.email, u.role],
    );
  }

  app = createApp(
    db,
    {
      handler: async () => new Response(null, { status: 404 }),
      resolve: async (req) => {
        const r = req.headers.get("x-test-role");
        if (r === "office") return office;
        if (r === "owner") return owner;
        if (r === "editor") return editor;
        if (r === "member") return member;
        throw new HttpError(401, "Sign in required");
      },
    },
    async (token) => {
      if (token === "bad-token") throw new HttpError(400, "Captcha failed");
    },
  );
});

after(async () => {
  await db?.close();
  if (/^kcf_events_test_[a-f0-9]+$/.test(dbName)) {
    await adminPool.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
  }
  await adminPool.end();
});

test("Step 1–3 end-to-end: hardened registration, QR pass & CID email, attendance, walk-in, multi-proctor rubric, nominations CSV import/export, and idempotent mass invite", async () => {
  // 1. Public dynamic form config
  const cfg = await request(app)
    .get("/api/v1/public/events/recruitment-2026/config")
    .expect(200);
  assert.equal(cfg.body.slug, "recruitment-2026");
  assert.ok(Array.isArray(cfg.body.formSchema));
  assert.ok(cfg.body.formSchema.some((f: any) => f.key === "driveLink"));

  // 1b. Unauthenticated registration & QR endpoints are rejected
  await request(app)
    .get("/api/v1/event-applicant/recruitment-2026/me")
    .expect(401);

  await request(app)
    .post("/api/v1/event-applicant/recruitment-2026/register")
    .set("Origin", origin)
    .send({
      fullName: "Ananya Mohanty",
      email: "23051234@kiit.ac.in",
      yearOfStudy: "2nd Year",
      domain: "Tech & Creative",
      extraFields: { branch: "CSE", expectations: "Build cool stuff" },
      turnstileToken: "ok",
      requestId: randomUUID(),
    })
    .expect(401);

  // Old unauthenticated public register endpoint is removed
  await request(app)
    .post("/api/v1/public/events/recruitment-2026/register")
    .set("Origin", origin)
    .send({})
    .expect(404);

  // Seed an isolated event_applicants account + session cookie for 23051234@kiit.ac.in
  const rawSessionToken = `test-applicant-token-${randomUUID()}`;
  const tokenHash = await sha256Hex(rawSessionToken);
  const applicantCookie = `${EVENT_SESSION_COOKIE}=${rawSessionToken}`;
  const insertedApplicant = await db.query(
    `INSERT INTO event_applicants (google_sub, email, name)
     VALUES ($1, $2, $3) RETURNING id`,
    ["google-sub-23051234", "23051234@kiit.ac.in", "Ananya Mohanty"],
  );
  await db.query(
    `INSERT INTO event_applicant_sessions (applicant_id, token_hash, expires_at)
     VALUES ($1, $2, now() + interval '1 day')`,
    [insertedApplicant.rows[0].id, tokenHash],
  );

  // Isolated applicant cookie has zero access to staff/admin routes
  await request(app)
    .get("/api/v1/events/me")
    .set("Cookie", applicantCookie)
    .expect(401);

  // Authenticated applicant state before registration
  const meBefore = await request(app)
    .get("/api/v1/event-applicant/recruitment-2026/me")
    .set("Cookie", applicantCookie)
    .expect(200);
  assert.equal(meBefore.body.applicant.email, "23051234@kiit.ac.in");
  assert.equal(meBefore.body.registration, null);

  // 2. Reject rollNo field in POST body (422), mismatched email (403), and abusive/malformed inputs (422)
  await request(app)
    .post("/api/v1/event-applicant/recruitment-2026/register")
    .set("Origin", origin)
    .set("Cookie", applicantCookie)
    .send({
      fullName: "Ananya Mohanty",
      rollNo: "99999999",
      email: "23051234@kiit.ac.in",
      yearOfStudy: "2nd Year",
      domain: "Tech & Creative",
      extraFields: { branch: "CSE", expectations: "Should reject rollNo field" },
      turnstileToken: "ok",
      requestId: randomUUID(),
    })
    .expect(422);

  await request(app)
    .post("/api/v1/event-applicant/recruitment-2026/register")
    .set("Origin", origin)
    .set("Cookie", applicantCookie)
    .send({
      fullName: "Ananya Mohanty",
      email: "other9999@kiit.ac.in",
      yearOfStudy: "2nd Year",
      domain: "Tech & Creative",
      extraFields: { branch: "CSE", expectations: "Spoofed email" },
      turnstileToken: "ok",
      requestId: randomUUID(),
    })
    .expect(403);

  await request(app)
    .post("/api/v1/event-applicant/recruitment-2026/register")
    .set("Origin", origin)
    .set("Cookie", applicantCookie)
    .send({
      fullName: "<script>alert(1)</script>",
      email: "23051234@kiit.ac.in",
      yearOfStudy: "2nd Year",
      domain: "Tech & Creative",
      extraFields: { expectations: "Build cool stuff" },
      turnstileToken: "ok",
      requestId: randomUUID(),
    })
    .expect(422);

  await request(app)
    .post("/api/v1/event-applicant/recruitment-2026/register")
    .set("Origin", origin)
    .set("Cookie", applicantCookie)
    .send({
      fullName: "Rohan Das",
      email: "23051234@kiit.ac.in",
      yearOfStudy: "2nd Year",
      domain: "Tech & Creative",
      extraFields: {
        branch: "CSE",
        expectations: "Want to build KCF tools",
        driveLink: "javascript:alert(1)",
      },
      turnstileToken: "ok",
      requestId: randomUUID(),
    })
    .expect(422);

  // 3. Valid authenticated registration (NO rollNo in body; backend extracts 23051234 from 23051234@kiit.ac.in)
  const reqId = randomUUID();
  const regRes = await request(app)
    .post("/api/v1/event-applicant/recruitment-2026/register")
    .set("Origin", origin)
    .set("Cookie", applicantCookie)
    .send({
      fullName: "  Ananya Mohanty  ",
      email: "  23051234@KIIT.AC.IN ",
      yearOfStudy: "2nd Year",
      domain: "tech-creative",
      extraFields: {
        branch: "CSE",
        experience: "Built React apps",
        expectations: "=HYPERLINK(\"http://evil.test\",\"click\") Learn consulting",
        driveLink: "https://drive.google.com/file/d/1ABC123/view",
      },
      turnstileToken: "ok",
      requestId: reqId,
    })
    .expect(201);

  assert.equal(regRes.body.rollNo, "23051234");
  assert.equal(regRes.body.email, "23051234@kiit.ac.in");
  assert.equal(regRes.body.domain, "Tech & Creative");
  assert.match(regRes.body.shortCode, /^KCF-26-[A-Z0-9]{4}$/);
  assert.match(regRes.body.qrToken, /^kcf:ev:[A-Za-z0-9_-]+$/);

  // Authenticated /me now returns the persisted QR pass
  const meAfter = await request(app)
    .get("/api/v1/event-applicant/recruitment-2026/me")
    .set("Cookie", applicantCookie)
    .expect(200);
  assert.equal(meAfter.body.registration.registrationId, regRes.body.registrationId);
  assert.equal(meAfter.body.registration.qrToken, regRes.body.qrToken);
  assert.equal(meAfter.body.registration.rollNo, "23051234");

  // Idempotent retry returns same registration
  const retryRes = await request(app)
    .post("/api/v1/event-applicant/recruitment-2026/register")
    .set("Origin", origin)
    .set("Cookie", applicantCookie)
    .send({
      fullName: "Ananya Mohanty",
      email: "23051234@kiit.ac.in",
      yearOfStudy: "2nd Year",
      domain: "Tech & Creative",
      extraFields: { branch: "CSE", expectations: "Same request" },
      turnstileToken: "ok",
      requestId: reqId,
    })
    .expect(201);
  assert.equal(retryRes.body.registrationId, regRes.body.registrationId);

  // Duplicate submission with new requestId rejected with 409 (no updates allowed)
  await request(app)
    .post("/api/v1/event-applicant/recruitment-2026/register")
    .set("Origin", origin)
    .set("Cookie", applicantCookie)
    .send({
      fullName: "Duplicate Student",
      email: "23051234@kiit.ac.in",
      yearOfStudy: "2nd Year",
      domain: "Marketing & Ops",
      extraFields: { branch: "CSE", expectations: "Trying to register twice" },
      turnstileToken: "ok",
      requestId: randomUUID(),
    })
    .expect(409);

  // Sign out invalidates the session cookie
  await request(app)
    .post("/api/v1/event-auth/sign-out")
    .set("Origin", origin)
    .set("Cookie", applicantCookie)
    .send({})
    .expect(200);

  await request(app)
    .get("/api/v1/event-applicant/recruitment-2026/me")
    .set("Cookie", applicantCookie)
    .expect(401);

  // 4. Verify QR confirmation email outbox job with inline CID PNG attachment
  const qrJobRow = (
    await db.query(
      `SELECT * FROM outbox_jobs WHERE type = 'event-registration-email' LIMIT 1`,
    )
  ).rows[0];
  assert.ok(qrJobRow, "Expected event-registration-email outbox job");

  const sentMails: MailMessage[] = [];
  await deliverJob(db, qrJobRow, async (mail) => {
    sentMails.push(mail);
    const encoded = encodeMessage("kcf@kiit.ac.in", mail);
    assert.ok(encoded.length > 200);
    return "mock-msg-id";
  });
  assert.equal(sentMails.length, 1);
  assert.equal(sentMails[0].attachments?.length, 1);
  assert.equal(sentMails[0].attachments![0].contentType, "image/png");
  assert.equal(
    sentMails[0].attachments![0].content.subarray(0, 4).toString("hex"),
    "89504e47",
  );

  // 5. Attendance Desk: QR lookup + check-in + live walk-in
  const lookup = await request(app)
    .get(
      `/api/v1/events/recruitment-2026/lookup?code=${encodeURIComponent(regRes.body.qrToken)}`,
    )
    .set("x-test-role", "member")
    .expect(200);
  assert.equal(lookup.body.registration.id, regRes.body.registrationId);

  const checkedIn = await request(app)
    .post(
      `/api/v1/events/recruitment-2026/registrations/${regRes.body.registrationId}/check-in`,
    )
    .set("Origin", origin)
    .set("x-test-role", "member")
    .expect(200);
  assert.equal(checkedIn.body.status, "being_evaluated");

  const walkIn = await request(app)
    .post("/api/v1/events/recruitment-2026/registrations/walk-in")
    .set("Origin", origin)
    .set("x-test-role", "member")
    .send({
      fullName: "Kabir Sen",
      rollNo: "23059999",
      email: "kabir@kiit.ac.in",
      yearOfStudy: "1st Year",
      domain: "Marketing & Ops",
      extraFields: { branch: "ECE", expectations: "Excited to lead campus campaigns" },
      markPresent: true,
      requestId: randomUUID(),
    })
    .expect(201);
  assert.equal(walkIn.body.status, "being_evaluated");
  assert.equal(walkIn.body.source, "walk_in");

  // CSV formula-injection neutralization check
  const regCsv = await request(app)
    .get("/api/v1/events/recruitment-2026/export/registrations.csv")
    .set("x-test-role", "member")
    .expect(200);
  assert.match(regCsv.text, /'=HYPERLINK/);

  // 6. Step 2: Proctor Terminal (two proctors evaluate same student)
  const queue = await request(app)
    .get("/api/v1/events/recruitment-2026/evaluations/queue")
    .set("x-test-role", "member")
    .expect(200);
  assert.equal(queue.body.items.length, 2);

  const eval1 = await request(app)
    .post(
      `/api/v1/events/recruitment-2026/registrations/${regRes.body.registrationId}/evaluations`,
    )
    .set("Origin", origin)
    .set("x-test-role", "member")
    .send({
      proctorName: "Aman Proctor",
      criteria: [
        { name: "Problem Solving", marks: 9, maxMarks: 10, comment: "Sharp" },
        { name: "Communication", marks: 8, maxMarks: 10, comment: "Clear" },
      ],
      overallComment: "Strong Tech fit",
    })
    .expect(201);
  assert.equal(eval1.body.totalMarks, 17);
  assert.equal(eval1.body.maxTotalMarks, 20);

  const eval2 = await request(app)
    .post(
      `/api/v1/events/recruitment-2026/registrations/${regRes.body.registrationId}/evaluations`,
    )
    .set("Origin", origin)
    .set("x-test-role", "editor")
    .send({
      proctorName: "Riya Lead",
      criteria: [
        { name: "Problem Solving", marks: 10, maxMarks: 10, comment: "Top" },
        { name: "Communication", marks: 9, maxMarks: 10, comment: "Great" },
      ],
      overallComment: "Definitely nominate",
    })
    .expect(201);
  assert.equal(eval2.body.totalMarks, 19);

  // 7. Step 3: Role guard (member forbidden on nominations/mass-invite)
  await request(app)
    .get("/api/v1/events/recruitment-2026/nominations")
    .set("x-test-role", "member")
    .expect(403);

  // Lead sees average score (18 / 20 across 2 proctors)
  const noms = await request(app)
    .get("/api/v1/events/recruitment-2026/nominations")
    .set("x-test-role", "editor")
    .expect(200);
  const ananyaRow = noms.body.items.find(
    (i: any) => i.id === regRes.body.registrationId,
  );
  assert.equal(ananyaRow.evaluationCount, 2);
  assert.equal(ananyaRow.averageMarks, 18);

  // Nominate both students directly via nomination toggle
  await request(app)
    .patch(
      `/api/v1/events/recruitment-2026/registrations/${regRes.body.registrationId}/nomination`,
    )
    .set("Origin", origin)
    .set("x-test-role", "editor")
    .send({ nominated: true })
    .expect(200);

  await request(app)
    .patch(
      `/api/v1/events/recruitment-2026/registrations/${walkIn.body.id}/nomination`,
    )
    .set("Origin", origin)
    .set("x-test-role", "editor")
    .send({ nominated: true })
    .expect(200);

  // Mass Invite is strictly office-only (non-office roles rejected with 403)
  await request(app)
    .post("/api/v1/events/recruitment-2026/nominations/mass-invite")
    .set("Origin", origin)
    .set("x-test-role", "editor")
    .send({
      subject: "Welcome to KCF KIIT!",
      message: "Congratulations on making it into the KCF cohort.",
    })
    .expect(403);

  // Idempotent Mass Invite (office role)
  const invite1 = await request(app)
    .post("/api/v1/events/recruitment-2026/nominations/mass-invite")
    .set("Origin", origin)
    .set("x-test-role", "office")
    .send({
      subject: "Welcome to KCF KIIT!",
      message: "Congratulations on making it into the KCF cohort.",
    })
    .expect(200);
  assert.equal(invite1.body.queuedCount, 2);

  // Second mass invite must queue 0 (no duplicate emails)
  const invite2 = await request(app)
    .post("/api/v1/events/recruitment-2026/nominations/mass-invite")
    .set("Origin", origin)
    .set("x-test-role", "office")
    .send({
      subject: "Welcome to KCF KIIT!",
      message: "Congratulations on making it into the KCF cohort.",
    })
    .expect(200);
  assert.equal(invite2.body.queuedCount, 0);

  // Deliver one nomination invite email via outbox handler
  const inviteJob = (
    await db.query(
      `SELECT * FROM outbox_jobs WHERE type = 'event-nomination-invite-email' LIMIT 1`,
    )
  ).rows[0];
  assert.ok(inviteJob);
  let deliveredInvite = false;
  await deliverJob(db, inviteJob, async (mail) => {
    assert.equal(mail.subject, "Welcome to KCF KIIT!");
    deliveredInvite = true;
    return "mock-invite-msg";
  });
  assert.equal(deliveredInvite, true);

  // Evaluations & Nominations CSV exports
  const evalCsv = await request(app)
    .get("/api/v1/events/recruitment-2026/export/evaluations.csv")
    .set("x-test-role", "editor")
    .expect(200);
  assert.match(evalCsv.text, /Aman Proctor/);
  assert.match(evalCsv.text, /Riya Lead/);

  const nomCsv = await request(app)
    .get("/api/v1/events/recruitment-2026/export/nominations.csv")
    .set("x-test-role", "editor")
    .expect(200);
  assert.match(nomCsv.text, /23051234/);
  assert.match(nomCsv.text, /23059999/);

  // 2-Sheet XLSX export (Sheet 1: Registered & Queue, Sheet 2: Evaluated & Selected with dynamic criteria columns)
  const xlsxRes = await request(app)
    .get("/api/v1/events/recruitment-2026/export/registrations.xlsx")
    .set("x-test-role", "editor")
    .buffer(true)
    .parse((res, callback) => {
      const chunks: Buffer[] = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => callback(null, Buffer.concat(chunks)));
    })
    .expect(200);
  assert.match(
    String(xlsxRes.headers["content-type"]),
    /spreadsheetml\.sheet/,
  );
  const xlsxBuf: Buffer = xlsxRes.body;
  // Valid ZIP/OOXML magic header (PK\x03\x04)
  assert.equal(xlsxBuf[0], 0x50);
  assert.equal(xlsxBuf[1], 0x4b);
  assert.equal(xlsxBuf[2], 0x03);
  assert.equal(xlsxBuf[3], 0x04);
  const xlsxXml = xlsxBuf.toString("utf8");
  assert.match(xlsxXml, /Registered &amp; Queue/);
  assert.match(xlsxXml, /Evaluated &amp; Selected/);
  assert.match(xlsxXml, /Criterion: Problem Solving/);
  assert.match(xlsxXml, /Aman Proctor/);
  assert.match(xlsxXml, /Riya Lead/);

  // 10. Office-only single registration delete + cascade + audit + student re-registration
  // Non-office roles (member, editor, owner) are strictly rejected with 403
  for (const deniedRole of ["member", "editor", "owner"]) {
    await request(app)
      .delete(`/api/v1/events/recruitment-2026/registrations/${regRes.body.registrationId}`)
      .set("Origin", origin)
      .set("x-test-role", deniedRole)
      .expect(403);
  }

  // Office role deletes the single registration cleanly
  const delRes = await request(app)
    .delete(`/api/v1/events/recruitment-2026/registrations/${regRes.body.registrationId}`)
    .set("Origin", origin)
    .set("x-test-role", "office")
    .expect(200);
  assert.equal(delRes.body.deletedId, regRes.body.registrationId);
  assert.equal(delRes.body.rollNo, "23051234");

  // Second delete of the same ID returns 404
  await request(app)
    .delete(`/api/v1/events/recruitment-2026/registrations/${regRes.body.registrationId}`)
    .set("Origin", origin)
    .set("x-test-role", "office")
    .expect(404);

  // Associated evaluations were cascaded and audit log was recorded
  const remainingEvals = await db.query(
    `SELECT id FROM event_evaluations WHERE registration_id = $1`,
    [regRes.body.registrationId],
  );
  assert.equal(remainingEvals.rows.length, 0);

  const deleteAudit = await db.query(
    `SELECT * FROM audit_logs WHERE action = 'event-delete-registration' AND resource = $1`,
    [regRes.body.registrationId],
  );
  assert.equal(deleteAudit.rows.length, 1);

  // Re-registration feature: create a fresh session for the same existing event_applicants row
  // and verify the student sees registration=null and can cleanly re-register
  const reregToken = `test-rereg-token-${randomUUID()}`;
  const reregCookie = `${EVENT_SESSION_COOKIE}=${reregToken}`;
  await db.query(
    `INSERT INTO event_applicant_sessions (applicant_id, token_hash, expires_at)
     VALUES ($1, $2, now() + interval '1 day')`,
    [insertedApplicant.rows[0].id, await sha256Hex(reregToken)],
  );

  const meAfterDelete = await request(app)
    .get("/api/v1/event-applicant/recruitment-2026/me")
    .set("Cookie", reregCookie)
    .expect(200);
  assert.equal(meAfterDelete.body.registration, null);

  const reregRes = await request(app)
    .post("/api/v1/event-applicant/recruitment-2026/register")
    .set("Origin", origin)
    .set("Cookie", reregCookie)
    .send({
      fullName: "Ananya Mohanty",
      email: "23051234@kiit.ac.in",
      yearOfStudy: "2nd Year",
      domain: "Marketing & Ops",
      extraFields: {
        branch: "CSE",
        expectations: "Re-registered after POC reset",
      },
      turnstileToken: "ok",
      requestId: randomUUID(),
    })
    .expect(201);
  assert.notEqual(reregRes.body.registrationId, regRes.body.registrationId);
  assert.equal(reregRes.body.rollNo, "23051234");
  assert.equal(reregRes.body.domain, "Marketing & Ops");
});
