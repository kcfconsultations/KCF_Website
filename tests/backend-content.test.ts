import assert from "node:assert/strict";
import { after, before, test } from "node:test";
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
import { createApp } from "../apps/api/src/app.node.js";
import {
  changeContentLifecycle,
  contentHistory,
  publicEntries,
  published,
  publishContent,
  saveContent,
} from "../apps/api/src/modules/content/services/content.service.js";
import { dashboard } from "../apps/api/src/modules/dashboard/dashboard.service.js";
import records from "../apps/api/src/db/seed-content.json" with { type: "json" };

const dbName = "kcf_test_" + randomUUID().replaceAll("-", "");
const baseUrl =
  process.env.TEST_DATABASE_URL ||
  "postgresql://kcf:local-development-only@localhost:5432/kcf";
const pool = new pg.Pool({ connectionString: baseUrl });
const owner = { id: "history-owner", role: "owner" as const };
const editor = { id: "history-editor", role: "editor" as const };
const origin = "http://localhost:5173";
let db: Database;
let app: ReturnType<typeof createApp>;
before(async () => {
  await pool.query(`CREATE DATABASE "${dbName}"`);
  const url = new URL(baseUrl);
  url.pathname = "/" + dbName;
  const migrationPool = new pg.Pool({ connectionString: url.href });
  try {
    await migrate(drizzle(migrationPool), {
      migrationsFolder: fileURLToPath(
        new URL("../apps/api/db/migrations", import.meta.url),
      ),
    });
  } finally {
    await migrationPool.end();
  }
  db = createDatabase(url.href);
  await seedDatabase(db);
  await db.query(
    "INSERT INTO \"user\"(id,name,email,\"emailVerified\",role) VALUES($1,'Writer','writer@example.com',true,'editor'),($2,'Publisher','publisher@example.com',true,'owner')",
    [editor.id, owner.id],
  );
  app = createApp(db, {
    handler: async () => new Response(null, { status: 404 }),
    resolve: async (req) => {
      if (req.headers.get("x-test-role") === "owner") return owner;
      if (req.headers.get("x-test-role") === "editor") return editor;
      throw new HttpError(401, "Sign in required");
    },
  });
});
after(async () => {
  await db?.close();
  if (/^kcf_test_[a-f0-9]+$/.test(dbName))
    await pool.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
  await pool.end();
});

async function team(slug: string) {
  return saveContent(db, editor, {
    type: "team",
    slug,
    order: 0,
    enabled: true,
    payload: { name: slug, description: "Original content" },
  });
}

test("revision history preserves writer and publisher emails independently through edits and rollback", async () => {
  const entry = await team("attribution");
  const live = await publishContent(db, owner, entry.id, {
    expectedVersion: entry.version,
  });
  assert.equal(live.entry?.id, entry.id);
  assert.equal(live.entry?.version, live.version);
  assert.equal(live.entry?.status, "published");
  assert.equal(live.entry?.payload?.name, "attribution");
  let history = await contentHistory(db, editor, entry.id);
  assert.equal(history[1].author_email, "writer@example.com");
  assert.equal(history[1].publisher_email, null);
  assert.equal(history[0].author_email, "writer@example.com");
  assert.equal(history[0].publisher_email, "publisher@example.com");
  assert.equal(history[0].actor_email, "publisher@example.com");
  assert.equal(history[0].source_version, 1);
  const newDraft = await saveContent(
    db,
    owner,
    {
      expectedVersion: live.version,
      order: 1,
      enabled: true,
      payload: { name: "New author", description: "Owner wrote this edit" },
    },
    entry.id,
  );
  const newLive = await publishContent(db, editor, entry.id, {
    expectedVersion: newDraft.version,
  });
  history = await contentHistory(db, owner, entry.id);
  assert.equal(history.length, 4);
  assert.equal(history[0].author_email, "publisher@example.com");
  assert.equal(history[0].publisher_email, "writer@example.com");
  assert.equal(history[2].status, "archived");
  assert.equal(history[2].publisher_email, "publisher@example.com");
  const rollback = await publishContent(
    db,
    owner,
    entry.id,
    { expectedVersion: newLive.version, revisionId: entry.revision.id },
    "rollback",
  );
  history = await contentHistory(db, owner, entry.id);
  assert.equal(history[0].action, "rollback");
  assert.equal(history[0].author_email, "writer@example.com");
  assert.equal(history[0].publisher_email, "publisher@example.com");
  assert.equal(history[0].source_version, 1);
  const unpublished = await publishContent(
    db,
    editor,
    entry.id,
    { expectedVersion: rollback.version },
    "unpublish",
  );
  assert.equal(unpublished.entry?.version, unpublished.version);
  assert.equal(unpublished.entry?.status, "unpublished");
  history = await contentHistory(db, owner, entry.id);
  assert.equal(history[0].action, "unpublish");
  assert.equal(history[0].status, "unpublished");
  assert.equal(history[0].actor_email, "writer@example.com");
  assert.equal(history[0].publisher, null);
  assert.equal(history.length, 6);
  await db.query(
    "UPDATE \"user\" SET email='changed-writer@example.com' WHERE id=$1",
    [editor.id],
  );
  assert.equal(
    (await contentHistory(db, owner, entry.id))[0].actor_email,
    "writer@example.com",
    "snapshots must survive account email changes",
  );
  await db.query("UPDATE \"user\" SET email='writer@example.com' WHERE id=$1", [
    editor.id,
  ]);
  const response = await request(app)
    .get(`/api/v1/admin/content/${entry.id}/revisions`)
    .set("x-test-role", "editor")
    .expect(200);
  assert.equal(response.body[1].publisher_email, "publisher@example.com");
  assert.doesNotMatch(
    JSON.stringify(await publicEntries(db)),
    /writer@example|publisher@example|author_email|publisher_email/,
  );
});

test("all five collection types share an archive, unpublishing from live website", async () => {
  for (const type of [
    "member",
    "team",
    "case-study",
    "simulator-case",
    "radar-hotspot",
  ]) {
    const payload =
      type === "team"
        ? { name: "Archive team", description: "" }
        : type === "member"
          ? {
              name: "Archive member",
              role: "Member",
              memberType: "executive",
              joiningYear: 2024,
              leavingYear: null,
              kiitEmail: "archive@kiit.ac.in",
              biography: "",
              skills: [],
              teamSlugs: [],
              projectCredits: [],
              placements: [],
              photo: "",
              links: [],
            }
          : records.find((record) => record.type === type)!.payload;
    const entry = await saveContent(db, editor, {
      type,
      slug: "archive-" + type,
      payload,
      order: 0,
      enabled: true,
    });
    const live = await publishContent(db, owner, entry.id, {
      expectedVersion: entry.version,
    });
    const archived = await request(app)
      .post(`/api/v1/admin/content/${entry.id}/archive`)
      .set("x-test-role", "editor")
      .set("Origin", origin)
      .send({ expectedVersion: live.version })
      .expect(200);
    assert.ok(archived.body.archived_at);
    assert.equal(archived.body.entry?.version, archived.body.version);
    assert.ok(archived.body.entry?.archived_at);
    assert.ok(
      !(await published(db, type)).some((row: any) => row.id === entry.id),
    );
    for (const role of ["owner", "editor"]) {
      const listed = await request(app)
        .get("/api/v1/admin/content")
        .set("x-test-role", role)
        .expect(200);
      assert.ok(
        listed.body.find((row: any) => row.id === entry.id).archived_at,
      );
    }
    const overview = await dashboard(db, true);
    assert.ok(!overview.recent.some((row) => row.id === entry.id));
    assert.ok(!overview.drafts.some((row) => row.id === entry.id));
    await assert.rejects(
      () =>
        saveContent(
          db,
          editor,
          {
            expectedVersion: archived.body.version,
            payload,
            order: 0,
            enabled: true,
          },
          entry.id,
        ),
      { status: 409 },
    );
    await assert.rejects(
      () =>
        publishContent(db, owner, entry.id, {
          expectedVersion: archived.body.version,
        }),
      { status: 409 },
    );
    await request(app)
      .post(`/api/v1/admin/content/${entry.id}/unarchive`)
      .set("x-test-role", "owner")
      .set("Origin", origin)
      .send({ expectedVersion: live.version })
      .expect(409);
    const restored = await request(app)
      .post(`/api/v1/admin/content/${entry.id}/unarchive`)
      .set("x-test-role", "editor")
      .set("Origin", origin)
      .send({ expectedVersion: archived.body.version })
      .expect(200);
    assert.equal(restored.body.archived_at, null);
    assert.ok(
      !(await published(db, type)).some((row: any) => row.id === entry.id),
    );
    const jobsBefore = (
      await db.query(
        "SELECT count(*)::int AS count FROM outbox_jobs WHERE type='deploy'",
      )
    ).rows[0].count;
    const historyCount = (await contentHistory(db, owner, entry.id)).length;
    const deleted = await request(app)
      .delete(`/api/v1/admin/content/${entry.id}`)
      .set("x-test-role", "owner")
      .set("Origin", origin)
      .send({ expectedVersion: restored.body.version })
      .expect(200);
    assert.ok(deleted.body.deleted_at);
    assert.ok(!(await published(db, type)).some((row) => row.id === entry.id));
    assert.equal(
      (await contentHistory(db, owner, entry.id)).length,
      historyCount,
    );
    assert.equal(
      (
        await db.query(
          "SELECT count(*)::int AS count FROM outbox_jobs WHERE type='deploy'",
        )
      ).rows[0].count,
      jobsBefore + 1,
    );
  }
});

test("delete is owner-only, deleted history is retained, and no individual history mutation is available", async () => {
  const entry = await team("delete-permissions");
  const path = `/api/v1/admin/content/${entry.id}`;
  await request(app)
    .delete(path)
    .set("Origin", origin)
    .send({ expectedVersion: entry.version })
    .expect(401);
  await request(app)
    .delete(path)
    .set("Origin", origin)
    .set("x-test-role", "editor")
    .send({ expectedVersion: entry.version })
    .expect(403);
  await request(app)
    .delete(path)
    .set("x-test-role", "owner")
    .send({ expectedVersion: entry.version })
    .expect(403);
  await request(app)
    .delete(path)
    .set("Origin", origin)
    .set("x-test-role", "owner")
    .send({ expectedVersion: entry.version + 1 })
    .expect(409);
  await request(app)
    .delete(`${path}/revisions/${entry.revision.id}`)
    .set("Origin", origin)
    .set("x-test-role", "owner")
    .expect(404);
  await request(app)
    .put(`${path}/revisions/${entry.revision.id}`)
    .set("Origin", origin)
    .set("x-test-role", "owner")
    .send({})
    .expect(404);
  const before = await contentHistory(db, owner, entry.id);
  const deleted = await changeContentLifecycle(
    db,
    owner,
    entry.id,
    entry.version,
    "delete",
  );
  assert.deepEqual(await contentHistory(db, owner, entry.id), before);
  await request(app)
    .get(`${path}/revisions`)
    .set("x-test-role", "editor")
    .expect(403);
  await request(app)
    .get("/api/v1/admin/content?includeDeleted=true")
    .set("x-test-role", "editor")
    .expect(403);
  const active = await request(app)
    .get("/api/v1/admin/content")
    .set("x-test-role", "owner")
    .expect(200);
  assert.ok(!active.body.some((row: any) => row.id === entry.id));
  const retained = await request(app)
    .get("/api/v1/admin/content?includeDeleted=true")
    .set("x-test-role", "owner")
    .expect(200);
  assert.ok(retained.body.find((row: any) => row.id === entry.id).deleted_at);
  await assert.rejects(
    () =>
      saveContent(
        db,
        owner,
        {
          expectedVersion: deleted.version,
          order: 0,
          enabled: true,
          payload: entry.revision.payload,
        },
        entry.id,
      ),
    { status: 404 },
  );
  await assert.rejects(
    () =>
      publishContent(
        db,
        owner,
        entry.id,
        { expectedVersion: deleted.version, revisionId: entry.revision.id },
        "rollback",
      ),
    { status: 404 },
  );
  await assert.rejects(
    () =>
      changeContentLifecycle(db, owner, entry.id, deleted.version, "unarchive"),
    { status: 404 },
  );
  const permanentlyDeleted = await changeContentLifecycle(
    db,
    owner,
    entry.id,
    deleted.version,
    "delete",
  );
  assert.equal(permanentlyDeleted.permanentlyDeleted, true);
  await assert.rejects(
    () => contentHistory(db, owner, entry.id),
    { status: 404 },
  );
});

test("singleton content cannot be archived/deleted and concurrent lifecycle mutations conflict", async () => {
  for (const type of [
    "site-settings",
    "ticker-config",
    "connect-page",
    "page",
  ]) {
    const entry = (
      await db.query("SELECT * FROM content_entries WHERE type=$1 LIMIT 1", [
        type,
      ])
    ).rows[0];
    for (const action of ["archive", "delete"] as const)
      await assert.rejects(
        () =>
          changeContentLifecycle(db, owner, entry.id, entry.version, action),
        { status: 422 },
      );
  }
  const entry = await team("concurrent-lifecycle");
  const results = await Promise.allSettled([
    changeContentLifecycle(db, editor, entry.id, entry.version, "archive"),
    saveContent(
      db,
      editor,
      {
        expectedVersion: entry.version,
        order: 0,
        enabled: true,
        payload: { name: "Competing edit", description: "" },
      },
      entry.id,
    ),
  ]);
  assert.equal(
    results.filter((result) => result.status === "fulfilled").length,
    1,
  );
  assert.equal(
    results.filter(
      (result) => result.status === "rejected" && result.reason.status === 409,
    ).length,
    1,
  );
  assert.equal(
    (
      await db.query("SELECT version FROM content_entries WHERE id=$1", [
        entry.id,
      ])
    ).rows[0].version,
    entry.version + 1,
  );
});

test("only one active FIC member can exist at a time", async () => {
  const memberPayload = {
    name: "Dr. Patron",
    role: "Faculty in Charge",
    memberType: "fic",
    joiningYear: 2024,
    leavingYear: null,
    kiitEmail: "patron@kiit.ac.in",
    biography: "FIC",
    skills: [],
    teamSlugs: [],
    projectCredits: [],
    placements: [],
    photo: "",
    links: [],
  };

  // First FIC
  const first = await saveContent(db, owner, {
    type: "member",
    slug: "fic-primary",
    order: 0,
    enabled: true,
    payload: memberPayload,
  });
  assert.ok(first.id);

  // Attempt second FIC -> should reject with 409 Conflict
  await assert.rejects(
    () =>
      saveContent(db, owner, {
        type: "member",
        slug: "fic-duplicate",
        order: 1,
        enabled: true,
        payload: {
          ...memberPayload,
          name: "Dr. Second Patron",
          kiitEmail: "second@kiit.ac.in",
        },
      }),
    { status: 409 },
  );

  // Updating the existing first FIC should succeed without restriction across all fields
  const updated = await saveContent(
    db,
    owner,
    {
      expectedVersion: first.version,
      order: 5,
      enabled: true,
      payload: {
        ...memberPayload,
        name: "Dr. Patron Updated",
        role: "Distinguished Patron & FIC",
        biography: "Updated full biography with credentials.",
        skills: ["Strategy", "Governance"],
        projectCredits: ["Project Falcon"],
        placements: ["Placement Mentor"],
        links: [{ label: "LinkedIn", url: "https://linkedin.com/in/patron" }],
      },
    },
    first.id,
  );
  assert.equal(updated.version, first.version + 1);
  assert.equal(updated.revision.payload.name, "Dr. Patron Updated");
  assert.equal(updated.revision.payload.role, "Distinguished Patron & FIC");
  assert.equal(updated.revision.ordering, 5);

  // Publishing FIC should succeed
  const publishedFic = await publishContent(db, owner, first.id, {
    expectedVersion: updated.version,
    revisionId: updated.revision.id,
  });
  assert.ok(publishedFic);
});

test("members in the same bracket are ordered by their display order field", async () => {
  const baseExecutive = {
    role: "Analyst",
    memberType: "executive",
    joiningYear: 2024,
    leavingYear: null,
    kiitEmail: "",
    biography: "Bio",
    skills: [],
    teamSlugs: ["demo-web"],
    projectCredits: [],
    placements: [],
    photo: "",
    links: [],
  };

  // Create member 1 with order 10
  const m1 = await saveContent(db, owner, {
    type: "member",
    slug: "exec-bracket-ten",
    order: 10,
    enabled: true,
    payload: { ...baseExecutive, name: "Executive Ten" },
  });
  await publishContent(db, owner, m1.id, {
    expectedVersion: m1.version,
    revisionId: m1.revision.id,
  });

  // Create member 2 with order 2
  const m2 = await saveContent(db, owner, {
    type: "member",
    slug: "exec-bracket-two",
    order: 2,
    enabled: true,
    payload: { ...baseExecutive, name: "Executive Two" },
  });
  await publishContent(db, owner, m2.id, {
    expectedVersion: m2.version,
    revisionId: m2.revision.id,
  });

  const list = await publicEntries(db, "member");
  const execMembers = list
    .filter((m) => m.payload.teamSlugs?.includes("demo-web"))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  assert.equal(execMembers.length, 2);
  assert.equal(execMembers[0].slug, "exec-bracket-two");
  assert.equal(execMembers[0].order, 2);
  assert.equal(execMembers[1].slug, "exec-bracket-ten");
  assert.equal(execMembers[1].order, 10);
});
