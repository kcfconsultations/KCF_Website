import { test, expect } from "@playwright/test";
import { randomUUID, createHmac } from "node:crypto";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase, type Database } from "../../packages/db/src/index.js";
import { seedDatabase } from "../../packages/db/src/seed.js";
import { createApp } from "../../apps/api/src/app.js";
import { createAuth } from "../../apps/api/src/auth.js";
import { config } from "../../apps/api/src/config.js";
import type { Server } from "node:http";
let db: Database;
let server: Server;
let auth: ReturnType<typeof createAuth>;
let sessionCookie: string;
const name = "kcf_test_" + randomUUID().replaceAll("-", "");
const base =
  process.env.TEST_DATABASE_URL ||
  "postgresql://kcf:local-development-only@localhost:5432/kcf";
const pool = new pg.Pool({ connectionString: base });
test.beforeAll(async () => {
  await pool.query(`CREATE DATABASE "${name}"`);
  const url = new URL(base);
  url.pathname = "/" + name;
  const connection = new pg.Pool({ connectionString: url.href });
  await migrate(drizzle(connection), {
    migrationsFolder: fileURLToPath(
      new URL("../../packages/db/migrations", import.meta.url),
    ),
  });
  await connection.end();
  db = createDatabase(url.href);
  await seedDatabase(db);
  config.origins.push("http://127.0.0.1:5175");
  config.BETTER_AUTH_URL = "http://127.0.0.1:3011";
  auth = createAuth(db, url.href);
  const app = createApp(db, auth, async (token) => {
    if (token !== "fixture-token") throw new Error("Missing fixture challenge");
  });
  server = app.listen(3011, "127.0.0.1");
  await db.query(
    'INSERT INTO "user"(id,name,email,"emailVerified",role) VALUES($1,$2,$3,true,$4)',
    ["qa-owner", "QA Owner", "owner@example.com", "owner"],
  );
  const token = randomUUID();
  await db.query(
    'INSERT INTO session(id,token,"userId","expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')',
    [randomUUID(), token, "qa-owner"],
  );
  sessionCookie = encodeURIComponent(
    token +
      "." +
      createHmac("sha256", config.BETTER_AUTH_SECRET)
        .update(token)
        .digest("base64"),
  );
});
test.afterAll(async () => {
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  await auth?.close();
  await db?.close();
  if (/^kcf_test_[a-f0-9]+$/.test(name))
    await pool.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
  await pool.end();
});
test("owner publishes content, toggles event DOM, creates a member, and receives an inquiry", async ({
  page,
  context,
}) => {
  await context.addCookies([
    {
      name: "better-auth.session_token",
      value: sessionCookie,
      url: "http://127.0.0.1:5175",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.route(
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
    (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: 'window.turnstile={render:(el,o)=>{setTimeout(()=>o.callback("fixture-token"),10);return 1},remove:()=>{}}',
      }),
  );
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/admin/content");
  await expect(page.getByText("QA Owner · owner")).toBeVisible();
  await page.getByLabel("Collection").selectOption("site-settings");
  await page.getByRole("button", { name: /^site ·/ }).click();
  const event = page.getByRole("group", { name: "eventCta", exact: true });
  await event.getByLabel("enabled", { exact: true }).uncheck();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Publish saved revision" }).click();
  await expect(page.getByRole("status")).toContainText("published");
  await page.goto("/");
  await expect(page.locator('[data-component="home-hero"]')).toBeVisible();
  await expect(page.locator('a[href*="docs.google.com/forms"]')).toHaveCount(0);
  await page.locator('[data-part="open-details"]').first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("dialog").locator('a[target="_blank"]'),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Close pillar details" }).click();
  await page.goto("/admin/content");
  await page.getByLabel("Collection").selectOption("site-settings");
  await page.getByRole("button", { name: /^site ·/ }).click();
  const enabledEvent = page.getByRole("group", {
    name: "eventCta",
    exact: true,
  });
  await enabledEvent.getByLabel("enabled", { exact: true }).check();
  await enabledEvent
    .getByLabel("url", { exact: true })
    .fill("https://example.com/new-event");
  await enabledEvent.getByLabel("label", { exact: true }).fill("Attend KCF");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Publish saved revision" }).click();
  await expect(page.getByRole("status")).toContainText("published");
  await page.goto("/members");
  await expect(
    page.locator('a[href="https://example.com/new-event"]').first(),
  ).toBeVisible();
  await page.goto("/admin/content");
  await page.getByLabel("Collection").selectOption("member");
  await page.getByRole("button", { name: "New entry" }).click();
  await page.getByLabel("Slug", { exact: true }).fill("qa-browser-member");
  await page.getByLabel("name", { exact: true }).fill("Browser Fixture");
  await page.getByLabel("role", { exact: true }).fill("Research Lead");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Publish saved revision" }).click();
  await expect(page.getByRole("status")).toContainText("published");
  await page.goto("/members");
  await expect(
    page.getByRole("heading", { name: "Browser Fixture" }),
  ).toBeVisible();
  await page.goto("/cases");
  await page.locator('[data-part="answer-option"]').first().click();
  await expect(
    page.getByRole("button", { name: "Proceed to Next Step" }),
  ).toBeVisible();
  await page.goto("/connect");
  await page.getByLabel("Name", { exact: true }).fill("Browser Sender");
  await page.getByLabel("Email", { exact: true }).fill("browser@example.com");
  await page
    .getByLabel("Message", { exact: true })
    .fill("Please share information about KCF partnerships.");
  await page
    .getByLabel(
      "I agree that KCF may use these details to respond to my inquiry.",
    )
    .check();
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Your message has been received",
  );
  await page.goto("/admin/inquiries");
  await expect(
    page.getByRole("heading", { name: "Browser Sender · Partners" }),
  ).toBeVisible();
  await page.getByLabel("Status", { exact: true }).selectOption("read");
  await expect(page.getByRole("status")).toContainText("Saved");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/members");
  await expect(
    page.getByRole("heading", { name: "Browser Fixture" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await expect(page.locator('[data-component="rupee-loader"]')).toHaveCount(0);
  await expect(page.locator('[data-component="logo-intro"]')).toHaveCount(0);
  await page.screenshot({
    path: "output/playwright/members-mobile.png",
    fullPage: true,
  });
  await page.route("**/api/v1/public/site", (route) => route.abort());
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(
    page.locator('a[href="https://example.com/new-event"]'),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Browser Fixture" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("forged and revoked administrator sessions are rejected", async ({
  request,
}) => {
  const actualSession = await request.get("/api/v1/auth/get-session", {
    headers: { Cookie: "better-auth.session_token=" + sessionCookie },
  });
  expect(actualSession.status()).toBe(200);
  expect((await actualSession.json()).user.email).toBe("owner@example.com");
  const oversized = await request.post("/api/v1/auth/sign-out", {
    headers: {
      Origin: "http://127.0.0.1:5175",
      Cookie: "better-auth.session_token=" + sessionCookie,
    },
    data: { padding: "x".repeat(270000) },
  });
  expect(oversized.status()).toBe(413);
  const forged = await request.get("/api/v1/admin/me", {
    headers: { Cookie: "better-auth.session_token=forged" },
  });
  expect(forged.status()).toBe(401);
  await db.query('DELETE FROM session WHERE "userId"=$1', ["qa-owner"]);
  const revoked = await request.get("/api/v1/admin/me", {
    headers: { Cookie: "better-auth.session_token=" + sessionCookie },
  });
  expect(revoked.status()).toBe(401);
});
