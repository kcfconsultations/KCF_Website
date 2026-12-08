import { cloudinary } from "../apps/api/src/integrations/cloudinary.js";
import { csvCell } from "../apps/api/src/shared/csv.js";
import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import request from "supertest";
import {
  createDatabase,
  HttpError,
  type Database,
} from "../apps/api/src/db/index.js";
import { seedDatabase } from "../apps/api/scripts/seed.js";
import records from "../apps/api/src/db/seed-content.json" with { type: "json" };
import {
  contentSchemas,
  validateContent,
  mediaInput,
} from "@kcf/contracts";
import { createApp } from "../apps/api/src/app.node.js";
import {
  saveContent,
  publishContent,
  published,
  checkMedia,
} from "../apps/api/src/modules/content/services/content.service.js";
import {
  deleteMedia,
  signUpload,
  completeUpload,
} from "../apps/api/src/modules/media/media.service.js";
import { invitedRole } from "../apps/api/src/modules/auth/auth.service.js";
import { cleanup, runOutboxOnce } from "../apps/api/src/modules/jobs/jobs.service.js";

import { rateLimit, hashIp } from "../apps/api/src/shared/security.js";
import { createTicker, validateSymbols } from "../apps/api/src/modules/ticker/ticker.service.js";
import { config } from "../apps/api/src/config/env.js";
import { seedDemo } from "../apps/api/scripts/demo.js";
import { deliverJob } from "../apps/api/src/modules/jobs/jobs.handlers.js";
import { createInvitation } from "../apps/api/src/modules/administrators/administrators.repository.js";
import { MailDeliveryError, type MailMessage } from "../apps/api/src/integrations/gmail.js";
const dbName = "kcf_test_" + randomUUID().replaceAll("-", "");
const baseUrl =
  process.env.TEST_DATABASE_URL ||
  "postgresql://kcf:local-development-only@localhost:5432/kcf";
const adminPool = new pg.Pool({ connectionString: baseUrl });
let db: Database;
let app: ReturnType<typeof createApp>;
const owner = { id: "owner", role: "owner" as const };
const editor = { id: "editor", role: "editor" as const };
const origin = "http://localhost:5173";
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
  await seedDatabase(db);
  app = createApp(
    db,
    {
      handler: async () => new Response(null, { status: 404 }),
      resolve: async (req) => {
        if (req.headers.get("x-test-role") === "owner") return owner;
        if (req.headers.get("x-test-role") === "editor") return editor;
        throw new HttpError(401, "Sign in required");
      },
    },
    async (token) => {
      if (token !== "test-valid") throw new HttpError(422, "Invalid challenge");
    },
  );
});
after(async () => {
  await db?.close();
  if (/^kcf_test_[a-f0-9]+$/.test(dbName))
    await adminPool.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
  await adminPool.end();
});
test("dashboard counts entries once and distinguishes a live record from its newer draft", async () => {
  await request(app).get("/api/v1/admin/dashboard").expect(401);
  const readDashboard = async (role = "owner") => (await request(app)
    .get("/api/v1/admin/dashboard").set("x-test-role", role).expect(200)).body;
  const before = await readDashboard();
  const baseline = before.counts.find((row: any) => row.type === "team") || { count: 0, published: 0, drafts: 0 };
  const saved = await saveContent(db, editor, {
    type: "team", slug: "dashboard-check", order: 0, enabled: true,
    payload: { name: "Dashboard check", description: "" },
  });
  const live = await publishContent(db, editor, saved.id, { expectedVersion: saved.version });
  await saveContent(db, editor, {
    expectedVersion: live.version, order: 0, enabled: true,
    payload: { name: "Dashboard draft check", description: "" },
  }, saved.id);
  const summary = await readDashboard();
  assert.deepEqual(summary.counts.find((row: any) => row.type === "team"), {
    type: "team", count: baseline.count + 1, published: baseline.published + 1, drafts: baseline.drafts + 1,
  });
  assert.equal(summary.drafts.find((row: any) => row.id === saved.id).title, "Dashboard draft check");
  assert.equal(summary.recent.find((row: any) => row.id === saved.id).title, "Dashboard check");
  assert.equal(summary.media.ready, 0);
  assert.equal(summary.settings.social_links, 2);
  assert.ok(summary.jobs.some((row: any) => row.status === "pending"));
  assert.deepEqual((await readDashboard("editor")).jobs, []);
  assert.ok(!summary.counts.some((row: any) => row.type === "home"));
  assert.doesNotMatch(JSON.stringify(summary), /notificationRecipients|"payload"|"message"/);
  // Restore the seeded fixture for the remaining integration tests.
  await db.query("DELETE FROM content_entries WHERE id=$1", [saved.id]);
});

test("every seeded type validates, seeding is idempotent and members are not fabricated", async () => {
  for (const row of records) validateContent(row.type as any, row.payload);
  await seedDatabase(db);
  assert.equal(
    (await db.query("SELECT count(*)::int AS count FROM content_entries"))
      .rows[0].count,
    records.length,
  );
  assert.equal((await published(db, "member")).length, 0);
  assert.equal(Object.keys(contentSchemas).length, 11);
});
test("validation rejects extra fields, bad links, and oversized media", () => {
  const site = structuredClone(
    records.find((r) => r.type === "site-settings")!.payload,
  ) as any;
  site.eventCta.url = "javascript:alert(1)";
  assert.throws(() => validateContent("site-settings", site));
  site.eventCta.url = "";
  site.eventCta.enabled = false;
  assert.doesNotThrow(() => validateContent("site-settings", site));
  site.eventCta.dashboardUrl = "javascript:alert(1)";
  assert.throws(() => validateContent("site-settings", site));
  site.eventCta.dashboardUrl = "https://recruitment.kcfkiit.in/dashboard";
  assert.doesNotThrow(() => validateContent("site-settings", site));
  site.eventCta.dashboardUrl = "";
  assert.doesNotThrow(() => validateContent("site-settings", site));
  site.footerContacts[0].url = "";
  assert.doesNotThrow(() => validateContent("site-settings", site));
  site.footerContacts[0].url = "/connect";
  assert.doesNotThrow(() => validateContent("site-settings", site));
  site.footerContacts[0].url = "javascript:alert(1)";
  assert.throws(() => validateContent("site-settings", site));
  site.footerContacts[0].url = "";
  site.eventCta.enabled = true;
  assert.throws(() => validateContent("site-settings", site));
  assert.throws(() =>
    validateContent("team", { name: "X", description: "", extra: true }),
  );
  assert.throws(() =>
    mediaInput.parse({
      name: "x",
      mimeType: "image/svg+xml",
      bytes: 100,
      alt: "x",
    }),
  );
  assert.throws(() =>
    mediaInput.parse({
      name: "x",
      mimeType: "image/png",
      bytes: 10485761,
      alt: "x",
    }),
  );
});
test("public API omits answers and private recipients and supports ETags", async () => {
  const response = await request(app).get("/api/v1/public/site").expect(200);
  assert.ok(response.headers.etag);
  assert.match(response.headers["cache-control"], /s-maxage=30/);
  assert.doesNotMatch(
    JSON.stringify(response.body),
    /"correct"|"feedback"|notificationRecipients|needsReview/,
  );
  await request(app)
    .get("/api/v1/public/site")
    .set("If-None-Match", response.headers.etag)
    .expect(304);
  await request(app).get("/api/v1/public/pages/connect").expect(200);
  await request(app).get("/api/v1/public/pages/absent").expect(404);
});
test("administrator endpoints reject anonymous access and editor owner-only operations", async () => {
  await request(app).get("/api/v1/admin/content").expect(401);
  await request(app)
    .get("/api/v1/admin/invites")
    .set("x-test-role", "editor")
    .expect(403);
  const r = await request(app)
    .get("/api/v1/admin/content")
    .set("x-test-role", "owner")
    .expect(200);
  assert.equal(r.headers["cache-control"], "no-store");
  await request(app)
    .post("/api/v1/admin/invites")
    .set("x-test-role", "owner")
    .send({ email: "invite@example.com", role: "editor" })
    .expect(403);
  await request(app)
    .get("/api/v1/admin/content")
    .set("Origin", "https://evil.example")
    .expect(403);
});
test("only active unaccepted invitations can create administrators", async () => {
  assert.equal(await invitedRole(db, "missing@example.com"), undefined);
  await db.query(
    "INSERT INTO admin_invites(email,role,expires_at) VALUES('active@example.com','editor',now()+interval '1 day'),('expired@example.com','owner',now()-interval '1 day')",
  );
  assert.equal(await invitedRole(db, "ACTIVE@example.com"), "editor");
  assert.equal(await invitedRole(db, "expired@example.com"), undefined);
  await db.query(
    "UPDATE admin_invites SET accepted_at=now() WHERE email='active@example.com'",
  );
  assert.equal(await invitedRole(db, "active@example.com"), undefined);
});
test("singleton office role is immutable via API, excluded from task assignments, and other roles require @kiit.ac.in", async () => {
  // 1. Non-@kiit.ac.in invitations are rejected on single and bulk endpoints
  await request(app)
    .post("/api/v1/admin/invites")
    .set("x-test-role", "owner")
    .set("Origin", origin)
    .send({ email: "outsider@gmail.com", role: "editor" })
    .expect(422);

  await request(app)
    .post("/api/v1/admin/invites/bulk")
    .set("x-test-role", "owner")
    .set("Origin", origin)
    .send({ emails: ["valid@kiit.ac.in", "outsider@gmail.com"], role: "member" })
    .expect(422);

  // 2. "office" role cannot be invited via API
  await request(app)
    .post("/api/v1/admin/invites")
    .set("x-test-role", "owner")
    .set("Origin", origin)
    .send({ email: "office-try@kiit.ac.in", role: "office" })
    .expect(422);

  // 3. Seed singleton office account with non-@kiit.ac.in official mail
  const officeId = "office-singleton-test";
  await db.query(
    `INSERT INTO "user" (id, name, email, "emailVerified", role, disabled)
     VALUES ($1, 'KCF Office', 'kcf.official@gmail.com', true, 'office', false)`,
    [officeId],
  );

  // 4. DB partial unique index blocks a second "office" user
  await assert.rejects(
    db.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", role, disabled)
       VALUES ('office-second-test', 'Second Office', 'kcf2@gmail.com', true, 'office', false)`,
    ),
  );

  // 5. Office account is immutable via PATCH /admin/users/:id
  await request(app)
    .patch(`/api/v1/admin/users/${officeId}`)
    .set("x-test-role", "owner")
    .set("Origin", origin)
    .send({ role: "editor", disabled: false })
    .expect(403);

  await request(app)
    .patch(`/api/v1/admin/users/${officeId}`)
    .set("x-test-role", "owner")
    .set("Origin", origin)
    .send({ role: "owner", disabled: true })
    .expect(403);

  // 6. Cannot promote another user to "office" via API
  await request(app)
    .patch("/api/v1/admin/users/editor-1")
    .set("x-test-role", "owner")
    .set("Origin", origin)
    .send({ role: "office", disabled: false })
    .expect(422);

  // 7. Pending "office" invite cannot be revoked via API
  const officeInviteRes = await db.query(
    `INSERT INTO admin_invites (email, role, expires_at, inviter)
     VALUES ('kcf.office.pending@gmail.com', 'office', now() + interval '7 days', 'bootstrap-office')
     RETURNING id`,
  );
  await request(app)
    .delete(`/api/v1/admin/invites/${officeInviteRes.rows[0].id}`)
    .set("x-test-role", "owner")
    .set("Origin", origin)
    .expect(403);

  // 8. "office" account is excluded from task assignees
  const assigneesRes = await request(app)
    .get("/api/v1/tasks/assignees")
    .set("x-test-role", "owner")
    .expect(200);
  const assignees = Array.isArray(assigneesRes.body)
    ? assigneesRes.body
    : assigneesRes.body.assignees || [];
  assert.ok(
    !assignees.some((u: any) => u.id === officeId || u.role === "office"),
    "Office account must never appear in task assignees",
  );
});
test("invitations queue atomically and only the current active invitation is mailed", async () => {
  const email = "mail-invite@kiit.ac.in";
  const invite = (role: string) => request(app).post("/api/v1/admin/invites")
    .set("x-test-role", role).set("Origin", origin).send({ email, role: "editor" });
  await invite("editor").expect(403);
  await invite("owner").expect(201);
  const first = (await db.query("SELECT * FROM admin_invites WHERE email=$1", [email])).rows[0];
  const jobsFor = async (id: string) => (await db.query("SELECT * FROM outbox_jobs WHERE type='admin-invite-email' AND payload->>'inviteId'=$1", [id])).rows;
  const firstJobs = await jobsFor(first.id);
  assert.equal(firstJobs.length, 1);
  const sent: MailMessage[] = [];
  const sender = async (message: MailMessage) => { sent.push(message); return "gmail-test-id"; };
  assert.equal(await deliverJob(db, firstJobs[0], sender), "gmail-test-id");
  assert.deepEqual(sent[0].to, [email]);
  assert.match(sent[0].text, /with Editor access/);
  assert.ok(sent[0].text.includes(config.ADMIN_APP_URL));
  assert.ok(sent[0].text.includes(email));
  assert.ok(sent[0].text.includes(new Date(first.expires_at).toUTCString()));
  assert.ok(sent[0].html, "admin invitation must include an HTML part");
  assert.ok(sent[0].html.includes(config.ADMIN_APP_URL));
  assert.ok(sent[0].html.includes(email));

  // Verify member-role invitation emits HTML + text fallback with Task Workspace only
  const memberInviteEmail = "member-mail-invite@kiit.ac.in";
  await request(app)
    .post("/api/v1/admin/invites")
    .set("x-test-role", "owner")
    .set("Origin", origin)
    .send({ email: memberInviteEmail, role: "member" })
    .expect(201);
  const memberInviteRow = (
    await db.query("SELECT * FROM admin_invites WHERE email=$1", [
      memberInviteEmail,
    ])
  ).rows[0];
  const memberJobs = await jobsFor(memberInviteRow.id);
  assert.equal(memberJobs.length, 1);
  const memberSent: MailMessage[] = [];
  await deliverJob(db, memberJobs[0], async (message) => {
    memberSent.push(message);
    return "gmail-member-invite-id";
  });
  assert.equal(memberSent.length, 1);
  assert.equal(
    memberSent[0].subject,
    "You are invited to the KCF Task Workspace",
  );
  assert.match(memberSent[0].text, /^Dear KCF Member,/);
  assert.ok(memberSent[0].text.includes(memberInviteEmail));
  assert.ok(memberSent[0].html, "member invitation must include an HTML part");
  assert.ok(memberSent[0].html.includes("Open Task Workspace"));
  assert.ok(memberSent[0].html.includes(memberInviteEmail));

  await invite("owner").expect(201);
  const current = (await db.query("SELECT * FROM admin_invites WHERE email=$1", [email])).rows[0];
  assert.notEqual(current.id, first.id);
  await deliverJob(db, firstJobs[0], sender);
  assert.equal(sent.length, 1, "superseded invite must not be sent");
  const currentJobs = await jobsFor(current.id);
  assert.equal(currentJobs.length, 1);
  await db.query("UPDATE admin_invites SET accepted_at=now() WHERE id=$1", [current.id]);
  await deliverJob(db, currentJobs[0], sender);
  assert.equal(sent.length, 1, "accepted invite must not be sent");
  await db.query("UPDATE admin_invites SET accepted_at=NULL,expires_at=now()-interval '1 second' WHERE id=$1", [current.id]);
  await deliverJob(db, currentJobs[0], sender);
  assert.equal(sent.length, 1, "expired invite must not be sent");
  await request(app).delete("/api/v1/admin/invites/" + current.id).set("x-test-role", "owner").set("Origin", origin).expect(204);
  await deliverJob(db, currentJobs[0], sender);
  assert.equal(sent.length, 1, "revoked invite must not be sent");

  let rolledBackId = "";
  await assert.rejects(() => db.transaction(async (c) => {
    rolledBackId = await createInvitation(c, "rollback-mail@example.com", "owner", "bootstrap");
    throw new Error("Abort transaction");
  }), /Abort transaction/);
  assert.equal((await db.query("SELECT id FROM admin_invites WHERE id=$1", [rolledBackId])).rows.length, 0);
  assert.equal((await jobsFor(rolledBackId)).length, 0);
});
test("drafts remain private; publishing and rollback are atomic and audited; stale writes conflict", async () => {
  const team = await saveContent(db, editor, {
    type: "team",
    slug: "qa-team",
    order: 1,
    enabled: true,
    payload: { name: "QA Team", description: "First" },
  });
  assert.equal((await published(db, "team")).length, 0);
  let result = await publishContent(db, editor, team.id, {
    expectedVersion: team.version,
  });
  const first = (await published(db, "team"))[0];
  assert.equal(first.payload.description, "First");
  const saved = await saveContent(
    db,
    editor,
    {
      expectedVersion: result.version,
      order: 2,
      enabled: true,
      payload: { name: "QA Team", description: "Second" },
    },
    team.id,
  );
  assert.equal((await published(db, "team"))[0].payload.description, "First");
  await assert.rejects(
    () =>
      saveContent(
        db,
        editor,
        {
          expectedVersion: result.version,
          order: 2,
          enabled: true,
          payload: { name: "QA Team", description: "Conflict" },
        },
        team.id,
      ),
    { status: 409 },
  );
  result = await publishContent(db, editor, team.id, {
    expectedVersion: saved.version,
  });
  assert.equal((await published(db, "team"))[0].payload.description, "Second");
  await assert.rejects(
    () =>
      publishContent(
        db,
        editor,
        team.id,
        { expectedVersion: result.version, revisionId: first.revision_id },
        "rollback",
      ),
    { status: 403 },
  );
  result = await publishContent(
    db,
    owner,
    team.id,
    { expectedVersion: result.version, revisionId: first.revision_id },
    "rollback",
  );
  assert.equal((await published(db, "team"))[0].payload.description, "First");
  await publishContent(
    db,
    editor,
    team.id,
    { expectedVersion: result.version },
    "unpublish",
  );
  assert.equal((await published(db, "team")).length, 0);
  assert.ok(
    (await db.query("SELECT * FROM audit_logs WHERE resource=$1", [team.id]))
      .rows.length >= 5,
  );
  assert.ok(
    (await db.query("SELECT * FROM outbox_jobs WHERE type='deploy'")).rows
      .length,
  );
});
test("event settings are owner-only and publication changes the public value", async () => {
  const entry = (await published(db, "site-settings"))[0];
  const payload = {
    ...entry.payload,
    socialLinks: [{ name: "Updated Social", url: "https://example.com/updated" }],
  };
  await assert.rejects(
    () =>
      saveContent(
        db,
        editor,
        { expectedVersion: entry.version, order: 0, enabled: true, payload },
        entry.id,
      ),
    { status: 403 },
  );
  const saved = await saveContent(
    db,
    owner,
    { expectedVersion: entry.version, order: 0, enabled: true, payload },
    entry.id,
  );
  assert.equal(
    (await published(db, "site-settings"))[0].payload.socialLinks[0].name,
    "LinkedIn",
  );
  await publishContent(db, owner, entry.id, { expectedVersion: saved.version });
  assert.equal(
    (await request(app).get("/api/v1/public/site")).body.entries.find(
      (e: any) => e.type === "site-settings",
    ).payload.socialLinks[0].name,
    "Updated Social",
  );
});
test("duplicate slugs fail and invalid media cannot be published", async () => {
  await assert.rejects(() =>
    saveContent(db, owner, {
      type: "team",
      slug: "qa-team",
      order: 0,
      enabled: true,
      payload: { name: "Duplicate", description: "" },
    }),
  );
  await assert.rejects(
    () => checkMedia(db, { photo: "https://untrusted.example/photo.png" }),
    { status: 422 },
  );
});
test("members remain private until published and are searchable", async () => {
  const m = await saveContent(db, editor, {
    type: "member",
    slug: "qa-member",
    order: 0,
    enabled: true,
    payload: {
      name: "QA Fixture",
      role: "Tester",
      memberType: "executive",
      joiningYear: 2024,
      leavingYear: 2026,
      kiitEmail: "qa@kiit.ac.in",
      biography: "Test only",
      skills: ["Research"],
      teamSlugs: [],
      projectCredits: [],
      placements: [],
      links: [],
    },
  });
  assert.equal(
    (await request(app).get("/api/v1/public/members")).body.total,
    0,
  );
  await publishContent(db, editor, m.id, { expectedVersion: m.version });
  const r = await request(app)
    .get("/api/v1/public/members?q=research&type=executive")
    .expect(200);
  assert.equal(r.body.total, 1);
  assert.equal(
    (await request(app).get("/api/v1/public/members?type=alumni")).body.total,
    0,
  );
});
test("removed cases and simulator endpoints return 404", async () => {
  await request(app).get("/api/v1/public/cases").expect(404);
  await request(app)
    .post("/api/v1/public/simulators/voltdrive/evaluate")
    .set("Origin", origin)
    .send({ revisionId: randomUUID(), step: 0, option: 0 })
    .expect(404);
});
test("inquiries persist before delivery, retries deduplicate, and invalid consent/challenges fail", async () => {
  const inquiry = {
    name: "QA Sender",
    email: "qa@example.com",
    organization: "",
    audience: "Students",
    message: "Integration test inquiry",
    consent: true,
    source: "connect",
    website: "",
    turnstileToken: "test-valid",
    requestId: randomUUID(),
  };
  const send = (body: any) =>
    request(app)
      .post("/api/v1/public/inquiries")
      .set("Origin", origin)
      .send(body);
  await send({ ...inquiry, consent: false }).expect(422);
  await send({ ...inquiry, turnstileToken: "bad" }).expect(422);
  await send(inquiry).expect(201);
  await send(inquiry).expect(201);
  const rows = (
    await db.query("SELECT * FROM inquiries WHERE request_id=$1", [
      inquiry.requestId,
    ])
  ).rows;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].ip_hash.length, 64);
  assert.notEqual(rows[0].ip_hash, "127.0.0.1");
  const jobs = (
    await db.query("SELECT * FROM outbox_jobs WHERE payload->>'inquiryId'=$1", [
      rows[0].id,
    ])
  ).rows;
  assert.equal(jobs.length, 2);
  const previousInbox = config.INQUIRY_NOTIFICATION_EMAIL;
  const connect = (await published(db, "connect-page"))[0].payload;
  try {
    for (const inbox of ["", "development-inbox@example.com"]) {
      config.INQUIRY_NOTIFICATION_EMAIL = inbox;
      const sent: MailMessage[] = [];
      for (const job of jobs) await deliverJob(db, job, async (message) => { sent.push(message); return "gmail-inquiry-test"; });
      const notification = sent.find((message) => message.replyTo === inquiry.email)!;
      const acknowledgment = sent.find((message) => !message.replyTo)!;
      assert.deepEqual(notification.to, inbox ? [inbox] : connect.notificationRecipients);
      assert.ok(notification.text.includes(inquiry.message));
      assert.ok(notification.text.includes(inquiry.name));
      assert.ok(notification.text.includes(config.ADMIN_APP_URL.replace(/\/$/, "") + "/inquiries"));
      assert.deepEqual(acknowledgment.to, [inquiry.email]);
      assert.equal(acknowledgment.subject, "KCF has received your message");
      assert.match(acknowledgment.text, /^Dear Visitor,/);
      assert.match(
        acknowledgment.text,
        /Thank you for reaching out to KCF \(Katalyst Consulting Forum\)\./,
      );
      assert.equal(acknowledgment.html, undefined);
      assert.equal(notification.html, undefined);
    }
  } finally {
    config.INQUIRY_NOTIFICATION_EMAIL = previousInbox;
  }
  await send({
    ...inquiry,
    website: "spam.example",
    requestId: randomUUID(),
  }).expect(422);
});
test("outbox failures are retryable and leases reclaim abandoned processing", async () => {
  await db.query("UPDATE outbox_jobs SET status='done'");
  const id = (
    await db.query(
      "INSERT INTO outbox_jobs(type,payload) VALUES('deploy','{}') RETURNING id",
    )
  ).rows[0].id;
  await runOutboxOnce(db, async () => {
    throw new Error("simulated failure");
  });
  let job = (await db.query("SELECT * FROM outbox_jobs WHERE id=$1", [id]))
    .rows[0];
  assert.equal(job.status, "pending");
  assert.equal(job.attempts, 1);
  await db.query(
    "UPDATE outbox_jobs SET status='processing',locked_at=now()-interval '6 minutes' WHERE id=$1",
    [id],
  );
  await runOutboxOnce(db, async () => {});
  job = (await db.query("SELECT * FROM outbox_jobs WHERE id=$1", [id])).rows[0];
  assert.equal(job.status, "done");
  assert.equal(job.attempts, 2);
});
test("mail jobs honor retry delays, sanitize failures and retain the Gmail message ID", async () => {
  await db.query("UPDATE outbox_jobs SET status='done'");
  const id = (await db.query("INSERT INTO outbox_jobs(type,payload) VALUES('admin-invite-email','{}') RETURNING id")).rows[0].id;
  await runOutboxOnce(db, async () => { throw new MailDeliveryError("Gmail sending limit reached", true, 600); });
  let job = (await db.query("SELECT *,available_at>now()+interval '9 minutes' AS delayed FROM outbox_jobs WHERE id=$1", [id])).rows[0];
  assert.equal(job.status, "pending");
  assert.equal(job.delayed, true);
  await db.query("UPDATE outbox_jobs SET available_at=now() WHERE id=$1", [id]);
  await runOutboxOnce(db, async () => { throw new MailDeliveryError("Gmail authorization failed", false); });
  job = (await db.query("SELECT * FROM outbox_jobs WHERE id=$1", [id])).rows[0];
  assert.equal(job.status, "failed");
  assert.equal(job.last_error, "Gmail authorization failed");
  await request(app).post(`/api/v1/admin/jobs/${id}/retry`).set("x-test-role", "owner").set("Origin", origin).expect(204);
  await runOutboxOnce(db, async () => "gmail-accepted-message-id");
  job = (await db.query("SELECT * FROM outbox_jobs WHERE id=$1", [id])).rows[0];
  assert.equal(job.status, "done");
  assert.equal(job.last_error, null);
  assert.equal(job.payload.providerMessageId, "gmail-accepted-message-id");
});
test("media with alt text can publish; referenced media and editor deletion are blocked", async () => {
  const image = (
    await db.query(
      "INSERT INTO media_assets(public_id,url,mime_type,bytes,name,alt,uploader,status) VALUES('kcf/test','https://res.cloudinary.com/test/image/upload/test.jpg','image/jpeg',100,'test','Portrait','owner','ready') RETURNING *",
    )
  ).rows[0];
  await assert.doesNotReject(() => checkMedia(db, { photo: image.url }));
  const m = await saveContent(db, editor, {
    type: "member",
    slug: "qa-image-member",
    order: 1,
    enabled: true,
    payload: {
      name: "Image Fixture",
      role: "Tester",
      memberType: "executive",
      joiningYear: 2024,
      leavingYear: null,
      kiitEmail: "image@kiit.ac.in",
      biography: "",
      skills: [],
      teamSlugs: [],
      projectCredits: [],
      placements: [],
      links: [],
      photo: image.url,
    },
  });
  await publishContent(db, editor, m.id, { expectedVersion: m.version });
  await assert.rejects(() => deleteMedia(db, owner, image.id), { status: 409 });
  await assert.rejects(() => deleteMedia(db, editor, image.id), {
    status: 403,
  });
  await db.query("UPDATE media_assets SET alt='' WHERE id=$1", [image.id]);
  await assert.rejects(() => checkMedia(db, { photo: image.url }), {
    status: 422,
  });
});
test("database rate limits survive repeated calls and CSV values are escaped", async () => {
  await rateLimit(db, "qa-limit", 1, 60);
  await assert.rejects(() => rateLimit(db, "qa-limit", 1, 60), { status: 429 });
  assert.equal(csvCell("=SUM(A1)"), '"\'=SUM(A1)"');
  assert.equal(csvCell('hello,"world"'), '"hello,""world"""');
  assert.equal(hashIp("127.0.0.1"), hashIp("127.0.0.1"));
});
test("inquiry retention deletes old messages and their queued email payloads", async () => {
  const old = (
    await db.query(
      "INSERT INTO inquiries(request_id,name,email,organization,audience,message,consent,source,ip_hash,created_at) VALUES($1,'old','old@example.com','','Students','Old message',true,'connect','hash',now()-interval '13 months') RETURNING id",
      [randomUUID()],
    )
  ).rows[0];
  await db.query(
    "INSERT INTO outbox_jobs(type,payload) VALUES('inquiry-email',$1)",
    [JSON.stringify({ inquiryId: old.id, target: "admin" })],
  );
  await cleanup(db);
  assert.equal(
    (await db.query("SELECT * FROM inquiries WHERE id=$1", [old.id])).rows
      .length,
    0,
  );
  assert.equal(
    (
      await db.query(
        "SELECT * FROM outbox_jobs WHERE payload->>'inquiryId'=$1",
        [old.id],
      )
    ).rows.length,
    0,
  );
});
test("ticker filters configured symbols and reports provider failure without inventing prices", async () => {
  validateSymbols({
    enabled: true,
    disclosure: "Test data",
    indianSymbols: ["TCS"],
    usSymbols: ["AAPL"],
  });
  assert.throws(() =>
    validateSymbols({
      enabled: true,
      disclosure: "Test data",
      indianSymbols: ["MADEUP"],
      usSymbols: [],
    }),
  );
  const ticker = createTicker(db, {
    indian: async () =>
      [
        {
          symbol: "TCS",
          market: "IN",
          price: 123,
          change: 1,
          changePercent: 1,
          isUp: true,
          lastUpdated: "2026-01-01",
        },
      ] as any,
    us: async () => {
      throw new Error("offline");
    },
  });
  const result = await ticker();
  assert.equal(result.stocks.length, 1);
  assert.equal(result.stale, true);
  assert.equal((await ticker()).stale, true);
  assert.equal(result.lastUpdated, "2026-01-01T00:00:00.000Z");
});

test("signed media uploads constrain format and completion verifies provider metadata", async (t) => {
  const previous = config.CLOUDINARY_API_SECRET;
  config.CLOUDINARY_API_SECRET = "test-secret-not-a-real-provider";
  try {
    const signed = await signUpload(db, editor, {
      name: "fixture.jpg",
      mimeType: "image/jpeg",
      bytes: 1024,
      alt: "Fixture portrait",
    });
    assert.match(signed.params.public_id, /^kcf\//);
    assert.equal(signed.params.overwrite, false);
    assert.equal(signed.params.allowed_formats, "jpg,jpeg,png,webp,avif");
    assert.equal(
      signed.signature,
      cloudinary.utils.api_sign_request(
        signed.params,
        config.CLOUDINARY_API_SECRET,
      ),
    );
    t.mock.method(
      cloudinary.api,
      "resource",
      async () =>
        ({
          format: "jpg",
          bytes: 1024,
          width: 100,
          height: 100,
          secure_url:
            "https://res.cloudinary.com/test/image/upload/fixture.jpg",
        }) as any,
    );
    const ready = await completeUpload(db, editor, signed.asset.id);
    assert.equal(ready.status, "ready");
    assert.equal(ready.width, 100);
    await deleteMedia(db, owner, ready.id);
    assert.equal(
      (
        await db.query("SELECT status FROM media_assets WHERE id=$1", [
          ready.id,
        ])
      ).rows[0].status,
      "deleted",
    );
    const oversize = await signUpload(db, editor, {
      name: "bad.jpg",
      mimeType: "image/jpeg",
      bytes: 1024,
      alt: "Rejected",
    });
    t.mock.method(
      cloudinary.api,
      "resource",
      async () => ({ format: "jpg", bytes: 10485761 }) as any,
    );
    let destroyed = false;
    t.mock.method(cloudinary.uploader, "destroy", async () => {
      destroyed = true;
      return {} as any;
    });
    await assert.rejects(() => completeUpload(db, editor, oversize.asset.id), {
      status: 422,
    });
    assert.equal(destroyed, true);
  } finally {
    config.CLOUDINARY_API_SECRET = previous;
  }
});

test("inquiry statuses, CSV export and permanent deletion enforce roles", async () => {
  const row = (await db.query("SELECT id FROM inquiries LIMIT 1")).rows[0];
  await request(app)
    .patch("/api/v1/admin/inquiries/" + row.id)
    .set("Origin", origin)
    .set("x-test-role", "editor")
    .send({ status: "archived" })
    .expect(200);
  assert.equal(
    (await db.query("SELECT status FROM inquiries WHERE id=$1", [row.id]))
      .rows[0].status,
    "archived",
  );
  const exported = await request(app)
    .get("/api/v1/admin/inquiries/export")
    .set("x-test-role", "editor")
    .expect(200);
  assert.match(exported.headers["content-type"], /text\/csv/);
  assert.equal(exported.headers["cache-control"], "no-store");
  await request(app)
    .delete("/api/v1/admin/inquiries/" + row.id)
    .set("Origin", origin)
    .set("x-test-role", "editor")
    .expect(403);
  await request(app)
    .delete("/api/v1/admin/inquiries/" + row.id)
    .set("Origin", origin)
    .set("x-test-role", "owner")
    .expect(204);
  assert.equal(
    (await db.query("SELECT id FROM inquiries WHERE id=$1", [row.id])).rows
      .length,
    0,
  );
});

test("concurrent saves serialize and invalid publication leaves the prior revision intact", async () => {
  const row = (await published(db, "home"))[0];
  const input = {
    expectedVersion: row.version,
    order: 0,
    enabled: true,
    payload: row.payload,
  };
  const results = await Promise.allSettled([
    saveContent(db, editor, input, row.id),
    saveContent(db, editor, input, row.id),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(
    results.filter((r) => r.status === "rejected" && r.reason.status === 409)
      .length,
    1,
  );
  const page = (await published(db, "page")).find((p) => p.slug === "members");
  assert.ok(page);
  await assert.rejects(
    () =>
      saveContent(
        db,
        editor,
        {
          expectedVersion: page.version,
          order: 0,
          enabled: true,
          payload: { ...page.payload, id: "connect", path: "/connect" },
        },
        page.id,
      ),
    { status: 422 },
  );
  const site = (await published(db, "site-settings"))[0];
  const saved = await saveContent(
    db,
    owner,
    {
      expectedVersion: site.version,
      order: 0,
      enabled: true,
      payload: {
        ...site.payload,
        logoUrl: "https://untrusted.example/logo.jpg",
      },
    },
    site.id,
  );
  await assert.rejects(
    () =>
      publishContent(db, owner, site.id, { expectedVersion: saved.version }),
    { status: 422 },
  );
  assert.equal(
    (await published(db, "site-settings"))[0].revision_id,
    site.revision_id,
  );
});

test("oversized requests and malformed ticker configuration are rejected safely", async () => {
  await request(app)
    .post("/api/v1/admin/content")
    .set("Origin", origin)
    .set("x-test-role", "owner")
    .send({ payload: "x".repeat(270000) })
    .expect(413);
  await request(app)
    .post("/api/v1/admin/content")
    .set("Origin", origin)
    .set("x-test-role", "owner")
    .send({
      type: "ticker-config",
      slug: "invalid",
      order: 0,
      enabled: true,
      payload: {},
    })
    .expect(422);
});

test("local demo fixtures cover collections without duplicate data or real delivery", async () => {
  const siteBefore = (await published(db, "site-settings"))[0];
  await seedDemo(db);
  const counts = async () =>
    (
      await db.query(
        "SELECT (SELECT count(*) FROM content_entries) AS entries,(SELECT count(*) FROM content_revisions) AS revisions,(SELECT count(*) FROM inquiries) AS inquiries,(SELECT count(*) FROM outbox_jobs) AS jobs",
      )
    ).rows[0];
  const before = await counts();
  await seedDemo(db);
  assert.deepEqual(await counts(), before);
  assert.equal(
    (await db.query("SELECT DISTINCT type FROM content_entries")).rows.length,
    11,
  );
  assert.equal(
    (await published(db, "member")).filter((e) => e.slug.startsWith("demo-"))
      .length,
    5,
  );
  assert.equal(
    (await published(db, "site-settings"))[0].revision_id,
    siteBefore.revision_id,
  );
  assert.equal(await invitedRole(db, "demo-editor@example.invalid"), undefined);
  const jobs = (
    await db.query("SELECT * FROM outbox_jobs WHERE payload->>'demo'='true'")
  ).rows;
  assert.equal(jobs.length, 3);
  for (const job of jobs) {
    assert.equal(job.status, "failed");
    await assert.rejects(() => deliverJob(db, job), /Demo jobs cannot/);
  }
  await assert.doesNotReject(() =>
    deliverJob(db, {
      type: "media-delete",
      payload: { publicId: "demo-local/pending" },
    }),
  );
});
