import assert from "node:assert/strict";
import { test } from "node:test";
import request from "supertest";
import { createApp } from "../apps/api/src/app.node.js";
import { config } from "../apps/api/src/config/env.js";
import { HttpError, type Database } from "../apps/api/src/db/index.js";
import type { AuthAdapter } from "../apps/api/src/modules/auth/auth.types.js";

// These HTTP composition tests intentionally do not exercise database behavior.
// Unexpected queries fail; domain integration tests use real PostgreSQL.
const noDatabase: Database = {
  async query() {
    throw new Error("Unexpected database query");
  },
  async transaction() {
    throw new Error("Unexpected database transaction");
  },
  async close() {},
};
const anonymous: AuthAdapter = {
  handler: async () => new Response(null, { status: 204 }),
  async resolve() {
    throw new HttpError(401, "Sign in required");
  },
};
const origin = config.origins[0];

test("every admin feature inherits authentication and uncached errors", async () => {
  const app = createApp(noDatabase, anonymous);
  for (const path of [
    "me",
    "templates",
    "dashboard",
    "content",
    "media",
    "inquiries",
    "invites",
    "audit",
    "jobs",
    "unknown",
  ]) {
    const response = await request(app)
      .get(`/api/v1/admin/${path}`)
      .expect(401);
    assert.equal(response.headers["cache-control"], "no-store");
    assert.equal(response.body.error, "Sign in required");
    assert.ok(response.headers["x-request-id"]);
  }
  await request(app)
    .patch("/api/v1/admin/users/someone")
    .set("Origin", origin)
    .send({})
    .expect(401);
});

test("origin checks run before feature handlers and CORS preflight succeeds", async () => {
  const app = createApp(noDatabase, anonymous);
  await request(app).post("/api/v1/public/inquiries").send({}).expect(403);
  await request(app)
    .get("/health/live")
    .set("Origin", "https://untrusted.invalid")
    .expect(403);
  const preflight = await request(app)
    .options("/api/v1/admin/content")
    .set("Origin", origin)
    .set("Access-Control-Request-Method", "POST")
    .expect(204);
  assert.equal(preflight.headers["access-control-allow-origin"], origin);
  assert.equal(preflight.headers["access-control-allow-credentials"], "true");
});

test("auth protection runs before the handler and leaves its request stream intact", async () => {
  const events: string[] = [];
  const db: Database = {
    ...noDatabase,
    async query(sql) {
      assert.match(sql, /insert into "?rate_limits"?/i);
      events.push("rate-limit");
      return { rows: [{ count: 1 }] };
    },
  };
  const auth: AuthAdapter = {
    ...anonymous,
    async handler(req) {
      events.push("handler");
      assert.equal(req.bodyUsed, false);
      return Response.json(await req.json());
    },
  };
  const app = createApp(db, auth, async (token) => {
    assert.equal(token, "test-challenge");
    events.push("challenge");
  });
  const response = await request(app)
    .post("/api/v1/auth/sign-in/social")
    .set("Origin", origin)
    .set("x-turnstile-token", "test-challenge")
    .send({ provider: "google" })
    .expect(200);
  assert.deepEqual(response.body, { provider: "google" });
  assert.deepEqual(events, ["rate-limit", "challenge", "handler"]);
});

test("health, unknown routes and parser errors keep their response contracts", async () => {
  let probes = 0;
  const db: Database = {
    ...noDatabase,
    async query(sql) {
      assert.equal(sql, "SELECT 1");
      probes++;
      return { rows: [] };
    },
  };
  const app = createApp(db, anonymous);
  await request(app).get("/health/live").expect(200, { status: "ok" });
  assert.equal(probes, 0);
  await request(app)
    .get("/health/release")
    .expect(200, { commit: "development" });
  assert.equal(probes, 0);
  await request(app).get("/health/ready").expect(200, { status: "ready" });
  assert.equal(probes, 1);
  for (const path of ["/missing", "/api/v1/public/missing"]) {
    const response = await request(app).get(path).expect(404);
    assert.equal(response.headers["cache-control"], "no-store");
    assert.equal(response.body.error, "Endpoint not found");
  }
  const malformed = await request(app)
    .post("/api/v1/public/inquiries")
    .set("Origin", origin)
    .set("Content-Type", "application/json")
    .send("{")
    .expect(400);
  assert.equal(malformed.headers["cache-control"], "no-store");
  const invalid = await request(app)
    .post("/api/v1/public/inquiries")
    .set("Origin", origin)
    .send({})
    .expect(422);
  assert.equal(invalid.body.error, "Validation failed");
  assert.equal(invalid.headers["cache-control"], "no-store");
});

test("member-role sessions are strictly blocked from every CMS admin route", async () => {
  const memberAuth: AuthAdapter = {
    handler: async () => new Response(null, { status: 204 }),
    async resolve() {
      return { id: "member-1", role: "member", email: "member@example.com" };
    },
  };
  const app = createApp(noDatabase, memberAuth);
  for (const path of [
    "me",
    "dashboard",
    "content",
    "media",
    "inquiries",
    "invites",
    "audit",
    "jobs",
  ]) {
    const response = await request(app)
      .get(`/api/v1/admin/${path}`)
      .expect(403);
    assert.equal(response.headers["cache-control"], "no-store");
    assert.equal(response.body.error, "Administrator permission required");
  }
});
