import { test, expect, type Page, type BrowserContext } from "@playwright/test";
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
const turnstileFixture =
  'window.turnstile={render:(el,o)=>{const input=document.createElement("input");input.type="hidden";input.name="cf-turnstile-response";input.value="fixture-token";el.appendChild(input);setTimeout(()=>o.callback("fixture-token"),10);return 1},remove:()=>{document.querySelectorAll("input[name=cf-turnstile-response]").forEach(el=>el.remove())}}';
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
  if (server)
    await new Promise<void>((resolve) => server.close(() => resolve()));
  await auth?.close();
  await db?.close();
  if (/^kcf_test_[a-f0-9]+$/.test(name))
    await pool.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
  await pool.end();
});
test("Content tabs share social links and limit footer and page editors", async ({
  page,
  context,
}) => {
  await page.route(
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
    (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: turnstileFixture,
      }),
  );
  await context.addCookies([
    {
      name: "better-auth.session_token",
      value: sessionCookie,
      url: "http://127.0.0.1:5175",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto("/admin/content");
  await expect(page.getByText("QA Owner · owner")).toBeVisible();
  await expect(page.getByLabel("Collection", { exact: true })).toHaveCount(0);
  await expect(
    page
      .getByRole("navigation", { name: "Content settings" })
      .getByRole("button"),
  ).toHaveText([
    "Join the event",
    "Social links",
    "Footer",
    "Ticker settings",
    "Members",
    "Teams",
    "Case studies",
    "Simulator cases",
    "Radar hotspots",
  ]);
  await expect(
    page
      .getByRole("region", { name: "Join the event", exact: true })
      .getByLabel("enabled", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "output/playwright/content-settings-desktop.png",
    fullPage: true,
  });
  for (const label of [
    "footerDescription",
    "footerTag",
    "footerExplore",
    "footerContact",
    "advisory",
    "email",
  ])
    await expect(page.getByLabel(label, { exact: true })).toHaveCount(0);
  const before = (
    await db.query(
      "SELECT r.payload FROM content_entries e JOIN content_revisions r ON r.entry_id=e.id WHERE e.type='site-settings' AND r.status='published'",
    )
  ).rows[0].payload;
  await page.getByRole("button", { name: "Social links", exact: true }).click();
  const social = page.getByRole("region", {
    name: "Social links",
    exact: true,
  });
  await social.getByLabel("name", { exact: true }).nth(0).fill("Our LinkedIn");
  await social
    .getByLabel("url", { exact: true })
    .nth(0)
    .fill("https://example.com/shared-linkedin");
  await social.getByRole("button", { name: "Add social link" }).click();
  await social.getByLabel("name", { exact: true }).nth(2).fill("YouTube");
  await social
    .getByLabel("url", { exact: true })
    .nth(2)
    .fill("https://example.com/shared-youtube");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Publish saved revision" }).click();
  await expect(page.getByRole("status")).toContainText("published");
  const after = (
    await db.query(
      "SELECT r.payload FROM content_entries e JOIN content_revisions r ON r.entry_id=e.id WHERE e.type='site-settings' AND r.status='published'",
    )
  ).rows[0].payload;
  expect(after).toEqual({
    ...before,
    socialLinks: [
      { name: "Our LinkedIn", url: "https://example.com/shared-linkedin" },
      before.socialLinks[1],
      { name: "YouTube", url: "https://example.com/shared-youtube" },
    ],
  });
  await page.getByRole("button", { name: "Footer", exact: true }).click();
  const footer = page.getByRole("region", { name: "Footer", exact: true });
  await expect(footer.getByLabel("footerTag", { exact: true })).toBeVisible();
  await expect(footer.getByLabel("url", { exact: true }).nth(0)).toHaveValue("");
  await footer
    .getByLabel("text", { exact: true })
    .nth(0)
    .fill("kcf@example.com");
  await page
    .getByLabel("footerTag", { exact: true })
    .fill("Shared footer test quote");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Publish saved revision" }).click();
  await expect(page.getByRole("status")).toContainText("published");
  const footerSaved = (
    await db.query(
      "SELECT r.payload FROM content_entries e JOIN content_revisions r ON r.entry_id=e.id WHERE e.type='site-settings' AND r.status='published'",
    )
  ).rows[0].payload;
  expect(footerSaved).toEqual({
    ...after,
    footerTag: "Shared footer test quote",
    footerContacts: [
      { ...after.footerContacts[0], text: "kcf@example.com" },
      after.footerContacts[1],
    ],
  });
  await page.goto("/connect");
  for (const link of after.socialLinks) {
    const connectLink = page.locator(
      `[data-page="connect"] a[href="${link.url}"]`,
    );
    const footerLink = page.locator(`footer a[href="${link.url}"]`);
    await expect(connectLink).toHaveText(link.name);
    await expect(footerLink).toHaveText(link.name);
  }
  await expect(
    page.locator("footer").getByRole("heading", { name: "Direct Contact" }),
  ).toBeVisible();
  const emailItem = page.locator("footer li").filter({ hasText: "kcf@example.com" });
  await expect(emailItem).toContainText("Email");
  await expect(emailItem.locator("a")).toHaveCount(0);
  await expect(
    page
      .locator("footer")
      .getByRole("link", { name: "Direct contact", exact: true }),
  ).toHaveAttribute("href", "/connect");
  await expect(page.locator("footer")).toContainText(
    "Shared footer test quote",
  );
});

test("owner publishes content, toggles event DOM, creates a member, and receives an inquiry", async ({
  page,
  context,
}) => {
  // This full public/admin workflow includes several page loads and animations.
  test.setTimeout(90000);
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
        body: turnstileFixture,
      }),
  );
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/admin/content");
  await expect(page.getByText("QA Owner · owner")).toBeVisible();
  await page
    .getByRole("button", { name: "Join the event", exact: true })
    .click();
  const event = page.getByRole("group", { name: "eventCta", exact: true });
  await event.getByLabel("enabled", { exact: true }).uncheck();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Publish saved revision" }).click();
  await expect(page.getByRole("status")).toContainText("published");
  await page.goto("/");
  await expect(page.locator('[data-component="home-hero"]')).toBeVisible();
  await expect(page.locator('a[href*="docs.google.com/forms"]')).toHaveCount(0);
  await expect(
    page.locator("[data-event-action], [data-event-container]"),
  ).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await expect(
    page.locator("#mobile-navigation [data-event-action]"),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Close navigation menu" }).click();
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.locator('[data-part="open-details"]').first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("dialog").locator('a[target="_blank"]'),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Close pillar details" }).click();
  await page.goto("/admin/content");
  await page
    .getByRole("button", { name: "Join the event", exact: true })
    .click();
  const enabledEvent = page.getByRole("group", {
    name: "eventCta",
    exact: true,
  });
  await enabledEvent.getByLabel("enabled", { exact: true }).check();
  await enabledEvent
    .getByLabel("url", { exact: true })
    .fill("https://example.com/new-event");
  await expect(enabledEvent.getByLabel("label", { exact: true })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Publish saved revision" }).click();
  await expect(page.getByRole("status")).toContainText("published");
  await page.goto("/members");
  await expect(
    page.locator('a[href="https://example.com/new-event"]').first(),
  ).toBeVisible();
  await page.goto("/admin/content");
  await page.getByRole("button", { name: "Members", exact: true }).click();
  await page.getByRole("button", { name: "Add member", exact: true }).click();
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
  await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveValue(
    "fixture-token",
  );
  const submission = page.waitForRequest(
    (request) =>
      request.url().endsWith("/api/v1/public/inquiries") &&
      request.method() === "POST",
  );
  await page.getByRole("button", { name: "Send message" }).click();
  const payload = (await submission).postDataJSON();
  expect(payload).not.toHaveProperty("cf-turnstile-response");
  expect(payload.turnstileToken).toBe("fixture-token");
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
async function openContent(page: Page, context: BrowserContext) {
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
        body: turnstileFixture,
      }),
  );
  await page.goto("/admin/dashboard");
  await expect(page.getByText("QA Owner · owner")).toBeVisible();
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("button", { name: "content", exact: true })
    .click();
  await expect(page.getByLabel("enabled", { exact: true })).toBeVisible();
}

test("multiple editors preserve local work across collapse, navigation, failures and conflicts", async ({
  page,
  context,
}) => {
  await openContent(page, context);
  for (const category of [
    "Members",
    "Teams",
    "Case studies",
    "Simulator cases",
    "Radar hotspots",
  ]) {
    await page.getByRole("button", { name: category, exact: true }).click();
    await expect(page.locator(".content-entry[open]")).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Case studies", exact: true }).click();
  const first = page.locator(".content-entry").nth(0);
  const second = page.locator(".content-entry").nth(1);
  await first.locator(":scope > summary").focus();
  await page.keyboard.press("Enter");
  await second.locator(":scope > summary").click();
  await expect(page.locator(".content-entry[open]")).toHaveCount(2);
  await expect(first.locator(".content-history")).not.toHaveAttribute("open");
  await first
    .getByLabel("overview", { exact: true })
    .fill("First independently edited case overview.");
  await second
    .getByLabel("overview", { exact: true })
    .fill("Second unsaved overview must remain intact.");
  await first.locator(":scope > summary").click();
  await first.locator(":scope > summary").click();
  await expect(first.getByLabel("overview", { exact: true })).toHaveValue(
    "First independently edited case overview.",
  );
  await page.getByRole("button", { name: "Footer", exact: true }).click();
  await page.getByRole("button", { name: "Case studies", exact: true }).click();
  await expect(page.locator(".content-entry[open]")).toHaveCount(0);
  await first.locator(":scope > summary").click();
  await second.locator(":scope > summary").click();
  await first.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(first.getByRole("status")).toContainText("Draft saved");
  await expect(second.getByLabel("overview", { exact: true })).toHaveValue(
    "Second unsaved overview must remain intact.",
  );
  const secondId = await second.getAttribute("data-entry-key");
  const failureUrl = `**/api/v1/admin/content/${secondId}`;
  await page.route(failureUrl, (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Temporary test failure" }),
    }),
  );
  await second.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(second.getByRole("alert")).toContainText(
    "Temporary test failure",
  );
  await expect(second.getByLabel("overview", { exact: true })).toHaveValue(
    "Second unsaved overview must remain intact.",
  );
  await page.unroute(failureUrl);
  const entries = await (
    await page.request.get("/api/v1/admin/content")
  ).json();
  const other = entries.find((entry: { id: string }) => entry.id === secondId);
  expect(other.payload.overview).not.toBe(
    "Second unsaved overview must remain intact.",
  );
  const competing = await page.request.put(
    `/api/v1/admin/content/${secondId}`,
    {
      headers: { Origin: "http://127.0.0.1:5175" },
      data: {
        expectedVersion: other.version,
        order: other.order,
        enabled: other.enabled,
        payload: { ...other.payload, overview: "Saved by another editor." },
      },
    },
  );
  expect(competing.status()).toBe(200);
  await second.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(second.getByRole("alert")).toContainText("Content changed");
  await expect(second.getByLabel("overview", { exact: true })).toHaveValue(
    "Second unsaved overview must remain intact.",
  );
  page.once("dialog", (dialog) => dialog.dismiss());
  await second.getByRole("button", { name: "Reload saved entry" }).click();
  await expect(second.getByLabel("overview", { exact: true })).toHaveValue(
    "Second unsaved overview must remain intact.",
  );
  page.once("dialog", (dialog) => dialog.accept());
  await second.getByRole("button", { name: "Reload saved entry" }).click();
  await expect(second.getByLabel("overview", { exact: true })).toHaveValue(
    "Saved by another editor.",
  );
  await expect(first.getByLabel("overview", { exact: true })).toHaveValue(
    "First independently edited case overview.",
  );
  await first.getByRole("button", { name: "Publish saved revision" }).click();
  await expect(first.getByRole("status")).toContainText("published");
  await first.getByRole("button", { name: "Unpublish", exact: true }).click();
  await expect(first.getByRole("status")).toContainText("Unpublished");
  await first.locator(".content-history > summary").click();
  await expect(
    first.locator(".content-history > details").first(),
  ).not.toHaveAttribute("open");
  await first.locator(".content-history > details > summary").first().click();
  await first
    .getByRole("button", { name: "Restore and publish", exact: true })
    .first()
    .click();
  await expect(first.getByRole("status")).toContainText(
    "restored and published",
  );
});

test("new panels, shared settings, navigation warnings and narrow layout", async ({
  page,
  context,
}) => {
  await openContent(page, context);
  await page.getByRole("button", { name: "Social links", exact: true }).click();
  await page
    .getByRole("region", { name: "Social links", exact: true })
    .getByLabel("url", { exact: true })
    .nth(0)
    .fill("https://example.com/shared-unsaved");
  await page.getByRole("button", { name: "Footer", exact: true }).click();
  await page
    .getByLabel("footerTag", { exact: true })
    .fill("Shared draft footer");
  await page
    .getByRole("button", { name: "Join the event", exact: true })
    .click();
  await expect(
    page
      .getByText("Saved draft · Unsaved changes", { exact: true })
      .or(page.getByText("Published · Unsaved changes", { exact: true })),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Social links", exact: true }).click();
  await expect(
    page
      .getByRole("region", { name: "Social links", exact: true })
      .getByLabel("url", { exact: true })
      .nth(0),
  ).toHaveValue("https://example.com/shared-unsaved");
  await page.getByRole("button", { name: "Teams", exact: true }).click();
  await expect(page.getByText("No teams yet.")).toBeVisible();
  await page.getByRole("button", { name: "Add team", exact: true }).click();
  const first = page.locator(".content-entry").nth(0);
  await first.getByLabel("Slug", { exact: true }).fill("qa-team-a");
  await first.getByLabel("name", { exact: true }).fill("QA Team A");
  await page.getByRole("button", { name: "Add team", exact: true }).click();
  const second = page.locator(".content-entry").nth(1);
  await second.getByLabel("Slug", { exact: true }).fill("qa-team-b");
  await second.getByLabel("name", { exact: true }).fill("QA Team B");
  await expect(page.locator(".content-entry[open]")).toHaveCount(2);
  await first.locator(":scope > summary").click();
  await first.locator(":scope > summary").click();
  await expect(first.getByLabel("name", { exact: true })).toHaveValue(
    "QA Team A",
  );
  await first.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(first.getByRole("status")).toContainText("Draft saved");
  await expect(second.getByLabel("name", { exact: true })).toHaveValue(
    "QA Team B",
  );
  page.once("dialog", (dialog) => dialog.dismiss());
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("button", { name: "dashboard" })
    .click();
  await expect(page).toHaveURL(/\/admin\/content$/);
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("link", { name: "Public website", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/content$/);
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.evaluate(() => window.history.back());
  await expect(page).toHaveURL(/\/admin\/content$/);
  await expect(second.getByLabel("name", { exact: true })).toHaveValue(
    "QA Team B",
  );
  const reloadDialog = page.waitForEvent("dialog");
  const cancelledReload = page.reload({ timeout: 2000 }).catch(() => null);
  const warning = await reloadDialog;
  expect(warning.type()).toBe("beforeunload");
  await warning.dismiss();
  await cancelledReload;
  await expect(second.getByLabel("name", { exact: true })).toHaveValue(
    "QA Team B",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "output/playwright/content-settings-mobile.png",
    fullPage: true,
  });
  await second.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(second.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Case studies", exact: true }).click();
  await page.getByRole("button", { name: "Teams", exact: true }).click();
  await expect(page.locator(".content-entry[open]")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Ticker settings", exact: true })
    .click();
  await expect(page.getByLabel("disclosure", { exact: true })).toBeVisible();
  await page
    .getByLabel("disclosure", { exact: true })
    .fill("Unsaved exit confirmation test");
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("button", { name: "dashboard" })
    .click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
});

test("Content loading retry and editor restrictions", async ({
  page,
  context,
}) => {
  await openContent(page, context);
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("button", { name: "dashboard" })
    .click();
  await page.route("**/api/v1/admin/content", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Loading failed for test" }),
    }),
  );
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("button", { name: "content", exact: true })
    .click();
  await expect(page.getByText("Loading failed for test")).toBeVisible();
  await page.unroute("**/api/v1/admin/content");
  await page.getByRole("button", { name: "Retry loading content" }).click();
  await expect(page.getByLabel("enabled", { exact: true })).toBeVisible();
  await page.route("**/api/v1/admin/me", (route) =>
    route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        id: "qa-owner",
        name: "QA Editor",
        email: "owner@example.com",
        role: "editor",
      }),
    }),
  );
  await page.reload();
  await expect(page.getByText("QA Editor · editor")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save draft", exact: true }),
  ).toBeDisabled();
  await expect(page.getByLabel("enabled", { exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Case studies", exact: true }).click();
  await page.locator(".content-entry > summary").first().click();
  await expect(
    page.getByRole("button", { name: "Save draft", exact: true }),
  ).toBeEnabled();
  await page.locator(".content-history > summary").click();
  await page.locator(".content-history > details > summary").first().click();
  await expect(
    page.getByRole("button", { name: "Restore and publish" }),
  ).toHaveCount(0);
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
