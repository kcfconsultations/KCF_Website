import { test, expect, type Page, type BrowserContext } from "@playwright/test";
import { randomUUID, createHmac } from "node:crypto";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase, type Database } from "../../apps/api/src/db/index.js";
import { seedDatabase } from "../../apps/api/scripts/seed.js";
import { createApp } from "../../apps/api/src/app.node.js";
import { createAuth } from "../../apps/api/src/modules/auth/auth.service.js";
import { config } from "../../apps/api/src/config/env.js";
let db: Database;
let server: ReturnType<typeof createApp>;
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
      new URL("../../apps/api/db/migrations", import.meta.url),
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
test("admin login preserves protected destinations and OAuth callback URLs", async ({
  page,
}) => {
  await page.route(
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
    (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: turnstileFixture,
      }),
  );
  await page.goto("/admin/content?section=teams");
  await expect(page).toHaveURL(/\/admin\/login\?returnTo=/);
  expect(new URL(page.url()).searchParams.get("returnTo")).toBe(
    "/admin/content?section=teams",
  );
  await expect(
    page.getByRole("heading", { name: "Administrator sign in" }),
  ).toBeVisible();

  let callbackURL = "";
  await page.route("**/api/v1/auth/sign-in/social", async (route) => {
    callbackURL = route.request().postDataJSON().callbackURL;
    await route.fulfill({ contentType: "application/json", body: "{}" });
  });
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect
    .poll(() => callbackURL)
    .toBe("http://127.0.0.1:5175/admin/content?section=teams");
});

test("authenticated login redirects only to safe registered admin routes", async ({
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
  await page.goto("/admin/login?returnTo=%2Fadmin%2Fcontent");
  await expect(page).toHaveURL(/\/admin\/content$/);
  await expect(page.getByRole("heading", { name: "Content" })).toBeVisible();

  await page.goto("/admin/login?returnTo=https%3A%2F%2Fexample.com");
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
});

test("session check failures stay on the requested route and can be retried", async ({
  page,
}) => {
  await page.route("**/api/v1/admin/me", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Session service is unavailable" }),
    }),
  );
  await page.goto("/admin/content");
  await expect(
    page.getByRole("heading", { name: "Unable to check your session" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/content$/);
  await page.unroute("**/api/v1/admin/me");
  await page.getByRole("button", { name: "Retry session check" }).click();
  await expect(page).toHaveURL(/\/admin\/login\?returnTo=/);
  expect(new URL(page.url()).searchParams.get("returnTo")).toBe(
    "/admin/content",
  );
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
      .getByRole("navigation", { name: "Content sections" })
      .getByRole("button"),
  ).toHaveText(["Members", "Teams"]);
  await page.goto("/admin/settings");
  await expect(
    page
      .getByRole("navigation", { name: "Site settings sections" })
      .getByRole("button"),
  ).toHaveText([
    "Join the event",
    "Social links",
    "Footer",
    "Ticker settings",
    "Radar hotspots",
  ]);
  await expect(
    page
      .getByRole("region", { name: "Join the event", exact: true })
      .getByLabel("Toggle button visibility", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/screenshots/content-settings-desktop.png",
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
  await social
    .getByLabel("Platform Name", { exact: true })
    .nth(0)
    .fill("Our LinkedIn");
  await social
    .getByLabel("Target URL", { exact: true })
    .nth(0)
    .fill("https://example.com/shared-linkedin");
  await social.getByRole("button", { name: "Add Custom Channel" }).click();
  await social
    .getByLabel("Platform Name", { exact: true })
    .nth(2)
    .fill("YouTube");
  await social
    .getByLabel("Target URL", { exact: true })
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
  await expect(
    footer.getByLabel("Target Link / URL (Optional)", { exact: true }).nth(0),
  ).toHaveValue("");
  await footer
    .getByLabel("Display Text", { exact: true })
    .nth(0)
    .fill("kcf@example.com");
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
  const emailItem = page
    .locator("footer li")
    .filter({ hasText: "kcf@example.com" });
  await expect(emailItem).toContainText("Email");
  await expect(emailItem.locator("a")).toHaveCount(0);
  await expect(
    page
      .locator("footer")
      .getByRole("link", { name: "Direct contact", exact: true }),
  ).toHaveAttribute("href", "/connect");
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
  await page.goto("/admin/settings");
  await expect(page.getByText("QA Owner · owner")).toBeVisible();
  await page
    .getByRole("button", { name: "Join the event", exact: true })
    .click();
  const event = page.getByRole("region", {
    name: "Join the event",
    exact: true,
  });
  await event
    .getByLabel("Toggle button visibility", { exact: true })
    .uncheck({ force: true });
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
  await expect(
    page.locator('[data-component="strategic-domains"]'),
  ).toBeVisible();
  await page.getByRole("group", { name: "Domain index", exact: true })
    .getByRole("button", { name: "Event Management" }).click();
  await expect(
    page.locator('[data-domain-card="event-management"]'),
  ).toHaveAttribute("data-active", "true");
  await expect(
    page.locator('[data-component="strategic-domains"] a[target="_blank"]'),
  ).toHaveCount(0);
  await page.goto("/admin/settings");
  await page
    .getByRole("button", { name: "Join the event", exact: true })
    .click();
  const enabledEvent = page.getByRole("region", {
    name: "Join the event",
    exact: true,
  });
  await enabledEvent
    .getByLabel("Toggle button visibility", { exact: true })
    .check({ force: true });
  await enabledEvent
    .getByLabel(/Registration URL/)
    .fill("https://example.com/new-event");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Publish saved revision" }).click();
  await expect(page.getByRole("status")).toContainText("published");
  await page.goto("/events");
  await expect(
    page.locator('a[href="https://example.com/new-event"]').first(),
  ).toBeVisible();
  await page.goto("/admin/content");
  await page.getByRole("button", { name: "Members", exact: true }).click();
  await page.getByRole("button", { name: "Add member", exact: true }).click();
  await page.getByLabel("name", { exact: true }).fill("Browser Fixture");
  await page.getByLabel("role", { exact: true }).fill("Research Lead");
  await page
    .getByRole("button", { name: "Create member", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.locator("summary").filter({ hasText: "Browser Fixture" }).click();
  await page.getByRole("button", { name: "Publish saved revision" }).click();
  await expect(page.getByRole("status")).toContainText("published");
  await page.goto("/members");
  await expect(page).toHaveURL(/\/members$/);
  await expect(
    page.getByRole("heading", { name: "Meet Our Team." }),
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
    page.getByRole("heading", { name: "Browser Sender", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Status", { exact: true }).selectOption("read");
  await expect(page.getByRole("status")).toContainText(
    "Inquiry status updated",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/members");
  await expect(page).toHaveURL(/\/members$/);
  await expect(
    page.getByRole("heading", { name: "Meet Our Team." }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await expect(page.locator('[data-component="rupee-loader"]')).toHaveCount(0);
  await expect(page.locator('[data-component="logo-intro"]')).toHaveCount(0);
  await page.screenshot({
    path: "test-results/screenshots/members-page-mobile.png",
    fullPage: true,
  });
  await page.route("**/api/v1/public/site", (route) => route.abort());
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(
    page.locator('a[href="https://example.com/new-event"]'),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Meet Our Team." }),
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
    .getByRole("link", { name: "Content", exact: true })
    .click();
  await expect(
    page.getByRole("navigation", { name: "Content sections" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Add member", exact: true }),
  ).toBeVisible();
}

test("multiple editors preserve local work across collapse, navigation, failures and conflicts", async ({
  page,
  context,
}) => {
  await openContent(page, context);
  for (const [slug, name] of [
    ["multi-team-1", "Multi Team One"],
    ["multi-team-2", "Multi Team Two"],
  ]) {
    const created = await page.request.post("/api/v1/admin/content", {
      headers: { Origin: "http://127.0.0.1:5175" },
      data: {
        type: "team",
        slug,
        order: 0,
        enabled: true,
        payload: { name, description: "Initial team description." },
      },
    });
    expect(created.status()).toBe(201);
  }
  await page.reload();
  for (const category of ["Members", "Teams"]) {
    await page.getByRole("button", { name: category, exact: true }).click();
    await expect(page.locator(".content-entry[open]")).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Teams", exact: true }).click();
  const first = page.locator(".content-entry").nth(0);
  const second = page.locator(".content-entry").nth(1);
  await first.locator(":scope > summary").focus();
  await page.keyboard.press("Enter");
  await second.locator(":scope > summary").click();
  await expect(page.locator(".content-entry[open]")).toHaveCount(2);
  await expect(first.locator(".content-history")).not.toHaveAttribute("open");
  await first
    .getByRole("textbox", {
      name: "Mandate & Focus Description",
      exact: true,
    })
    .fill("First independently edited team overview.");
  await second
    .getByRole("textbox", {
      name: "Mandate & Focus Description",
      exact: true,
    })
    .fill("Second unsaved overview must remain intact.");
  await first.locator(":scope > summary").click();
  await first.locator(":scope > summary").click();
  await expect(
    first.getByRole("textbox", {
      name: "Mandate & Focus Description",
      exact: true,
    }),
  ).toHaveValue("First independently edited team overview.");
  await page.getByRole("button", { name: "Members", exact: true }).click();
  await page.getByRole("button", { name: "Teams", exact: true }).click();
  await expect(page.locator(".content-entry[open]")).toHaveCount(0);
  await first.locator(":scope > summary").click();
  await second.locator(":scope > summary").click();
  await first.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await expect(
    second.getByRole("textbox", {
      name: "Mandate & Focus Description",
      exact: true,
    }),
  ).toHaveValue("Second unsaved overview must remain intact.");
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
  await expect(page.getByRole("alert")).toContainText("Temporary test failure");
  await expect(
    second.getByRole("textbox", {
      name: "Mandate & Focus Description",
      exact: true,
    }),
  ).toHaveValue("Second unsaved overview must remain intact.");
  await page.unroute(failureUrl);
  const entries = await (
    await page.request.get("/api/v1/admin/content")
  ).json();
  const other = entries.find((entry: { id: string }) => entry.id === secondId);
  expect(other.payload.description).not.toBe(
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
        payload: { ...other.payload, description: "Saved by another editor." },
      },
    },
  );
  expect(competing.status()).toBe(200);
  await second.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Content changed");
  await expect(
    second.getByRole("textbox", {
      name: "Mandate & Focus Description",
      exact: true,
    }),
  ).toHaveValue("Second unsaved overview must remain intact.");
  await second.getByRole("button", { name: "Reload saved entry" }).click();
  await page
    .locator('[data-component="confirm-dialog"] [data-part="confirm-cancel"]')
    .click();
  await expect(
    second.getByRole("textbox", {
      name: "Mandate & Focus Description",
      exact: true,
    }),
  ).toHaveValue("Second unsaved overview must remain intact.");
  await second.getByRole("button", { name: "Reload saved entry" }).click();
  await page
    .locator('[data-component="confirm-dialog"] [data-part="confirm-accept"]')
    .click();
  await expect(
    second.getByRole("textbox", {
      name: "Mandate & Focus Description",
      exact: true,
    }),
  ).toHaveValue("Saved by another editor.");
  await expect(
    first.getByRole("textbox", {
      name: "Mandate & Focus Description",
      exact: true,
    }),
  ).toHaveValue("First independently edited team overview.");
  await first.getByRole("button", { name: "Publish saved revision" }).click();
  await expect(page.getByRole("status")).toContainText("published");
  await first.getByRole("button", { name: "Unpublish", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Unpublished");
  await first.locator(".content-history > summary").click();
  await expect(
    first.locator(".content-history > details").first(),
  ).not.toHaveAttribute("open");
  await first.locator(".content-history > details > summary").first().click();
  await first
    .getByRole("button", { name: "Restore and publish", exact: true })
    .first()
    .click();
  await expect(page.getByRole("status")).toContainText(
    "restored and published",
  );
  await db.query(
    "DELETE FROM content_entries WHERE type='team' AND slug IN ('multi-team-1','multi-team-2')",
  );
});

test("new panels, shared settings, navigation warnings and narrow layout", async ({
  page,
  context,
}) => {
  await openContent(page, context);
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("link", { name: "Site Settings", exact: true })
    .click();
  await expect(
    page.getByRole("navigation", { name: "Site settings sections" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Social links", exact: true }).click();
  await page
    .getByRole("region", { name: "Social links", exact: true })
    .getByLabel("Target URL", { exact: true })
    .nth(0)
    .fill("https://example.com/shared-unsaved");
  await page.getByRole("button", { name: "Footer", exact: true }).click();
  await page
    .getByRole("region", { name: "Footer", exact: true })
    .getByLabel("Display Text", { exact: true })
    .nth(0)
    .fill("shared@example.com");
  await page
    .getByRole("button", { name: "Join the event", exact: true })
    .click();
  await expect(
    page
      .getByText("Saved draft (unpublished) · Unsaved changes", { exact: true })
      .or(page.getByText("Published · Unsaved changes", { exact: true })),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Social links", exact: true }).click();
  await expect(
    page
      .getByRole("region", { name: "Social links", exact: true })
      .getByLabel("Target URL", { exact: true })
      .nth(0),
  ).toHaveValue("https://example.com/shared-unsaved");
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("link", { name: "Content", exact: true })
    .click();
  await page.getByRole("button", { name: "Teams", exact: true }).click();
  await expect(page.getByText("No teams yet.")).toBeVisible();
  await page.getByRole("button", { name: "Add team", exact: true }).click();
  const first = page.locator(".content-entry").nth(0);
  await first
    .getByLabel("System Identifier / Slug", { exact: true })
    .fill("qa-team-a");
  await first
    .getByLabel("Practice Wing / Team Name", { exact: true })
    .fill("QA Team A");
  await page.getByRole("button", { name: "Add team", exact: true }).click();
  const second = page.locator(".content-entry").nth(1);
  await second
    .getByLabel("System Identifier / Slug", { exact: true })
    .fill("qa-team-b");
  await second
    .getByLabel("Practice Wing / Team Name", { exact: true })
    .fill("QA Team B");
  await expect(page.locator(".content-entry[open]")).toHaveCount(2);
  await first.locator(":scope > summary").click();
  await first.locator(":scope > summary").click();
  await expect(
    first.getByLabel("Practice Wing / Team Name", { exact: true }),
  ).toHaveValue("QA Team A");
  await first.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await expect(
    second.getByLabel("Practice Wing / Team Name", { exact: true }),
  ).toHaveValue("QA Team B");
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("link", { name: "Overview", exact: true })
    .click();
  await page
    .locator('[data-component="confirm-dialog"] [data-part="confirm-cancel"]')
    .click();
  await expect(page).toHaveURL(/\/admin\/content$/);
  await page.getByRole("link", { name: "Public website", exact: true }).click();
  await page
    .locator('[data-component="confirm-dialog"] [data-part="confirm-cancel"]')
    .click();
  await expect(page).toHaveURL(/\/admin\/content$/);
  await page.evaluate(() => window.history.back());
  await page
    .locator('[data-component="confirm-dialog"] [data-part="confirm-cancel"]')
    .click();
  await expect(page).toHaveURL(/\/admin\/content$/);
  await expect(
    second.getByLabel("Practice Wing / Team Name", { exact: true }),
  ).toHaveValue("QA Team B");
  const reloadDialog = page.waitForEvent("dialog");
  const cancelledReload = page.reload({ timeout: 2000 }).catch(() => null);
  const warning = await reloadDialog;
  expect(warning.type()).toBe("beforeunload");
  await warning.dismiss();
  await cancelledReload;
  await expect(
    second.getByLabel("Practice Wing / Team Name", { exact: true }),
  ).toHaveValue("QA Team B");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/screenshots/content-settings-mobile.png",
    fullPage: true,
  });
  await second.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Members", exact: true }).click();
  await page.getByRole("button", { name: "Teams", exact: true }).click();
  await expect(page.locator(".content-entry[open]")).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("link", { name: "Site Settings", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Ticker settings", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", {
      name: "Market Hours & Realtime Quote Disclosure",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("textbox", {
      name: "Market Hours & Realtime Quote Disclosure",
      exact: true,
    })
    .fill("Unsaved exit confirmation test");
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("link", { name: "Overview", exact: true })
    .click();
  await page
    .locator('[data-component="confirm-dialog"] [data-part="confirm-accept"]')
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
    .getByRole("link", { name: "Overview", exact: true })
    .click();
  await page.route("**/api/v1/admin/content{,?*}", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Loading failed for test" }),
    }),
  );
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("link", { name: "Content", exact: true })
    .click();
  await expect(
    page
      .getByRole("region", { name: "Members" })
      .getByText("Loading failed for test"),
  ).toBeVisible();
  await page.unroute("**/api/v1/admin/content{,?*}");
  await page.getByRole("button", { name: "Try loading again" }).click();
  await expect(
    page.getByRole("button", { name: "Add member", exact: true }),
  ).toBeVisible();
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
  await page.goto("/admin/settings");
  await expect(page.getByText("QA Editor · editor")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save draft", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByLabel("Toggle button visibility", { exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("link", { name: "Content", exact: true })
    .click();
  await page.getByRole("button", { name: "Teams", exact: true }).click();
  await page.locator(".content-entry > summary").first().click();
  await page
    .getByRole("textbox", {
      name: "Mandate & Focus Description",
      exact: true,
    })
    .fill("Editor update to verify Save draft enables.");
  await expect(
    page.getByRole("button", { name: "Save draft", exact: true }),
  ).toBeEnabled();
  await page.locator(".content-history > summary").click();
  await page.locator(".content-history > details > summary").first().click();
  await expect(
    page.getByRole("button", { name: "Restore and publish" }),
  ).toHaveCount(0);
});

test("shared collection archive, owner-only deletion and revision attribution", async ({
  page,
  context,
  browser,
}) => {
  const writerId = "lifecycle-writer";
  const writerToken = randomUUID();
  await db.query(
    "INSERT INTO \"user\"(id,name,email,\"emailVerified\",role) VALUES($1,'Writer','writer@example.com',true,'editor')",
    [writerId],
  );
  await db.query(
    'INSERT INTO session(id,token,"userId","expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')',
    [randomUUID(), writerToken, writerId],
  );
  const writerCookie = encodeURIComponent(
    writerToken +
      "." +
      createHmac("sha256", config.BETTER_AUTH_SECRET)
        .update(writerToken)
        .digest("base64"),
  );
  const writerContext = await browser.newContext({
    baseURL: "http://127.0.0.1:5175",
  });
  try {
    await writerContext.addCookies([
      {
        name: "better-auth.session_token",
        value: writerCookie,
        domain: "127.0.0.1",
        path: "/",
      },
    ]);
    const createTeam = async (slug: string, name: string) => {
      const response = await writerContext.request.post(
        "/api/v1/admin/content",
        {
          headers: { Origin: "http://127.0.0.1:5175" },
          data: {
            type: "team",
            slug,
            order: 0,
            enabled: true,
            payload: { name, description: "Original writer's draft" },
          },
        },
      );
      expect(response.status()).toBe(201);
      return response.json();
    };
    const entry = await createTeam("shared-archive", "Shared archive fixture");
    const other = await createTeam(
      "unsaved-neighbor",
      "Unsaved neighboring entry",
    );
    await openContent(page, context);
    await page.getByRole("button", { name: "Teams", exact: true }).click();
    const panel = page.locator(`[data-entry-key="${entry.id}"]`);
    const neighbor = page.locator(`[data-entry-key="${other.id}"]`);
    await panel.locator(":scope > summary").click();
    await panel
      .getByRole("button", { name: "Publish saved revision", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("published");
    await panel.locator(".content-history > summary").click();
    const publishedRow = panel.locator(".content-history > details").first();
    await expect(publishedRow.locator(":scope > summary")).toContainText(
      "Written by writer@example.com",
    );
    await expect(publishedRow.locator(":scope > summary")).toContainText(
      "Published by owner@example.com",
    );
    await neighbor.locator(":scope > summary").click();
    await neighbor
      .getByRole("textbox", {
        name: "Mandate & Focus Description",
        exact: true,
      })
      .fill("Keep this unsaved neighboring work");
    await panel
      .getByRole("button", { name: "Archive entry", exact: true })
      .click();
    await page
      .locator('[data-component="confirm-dialog"] [data-part="confirm-cancel"]')
      .click();
    await expect(panel).toBeVisible();
    await panel
      .getByRole("button", { name: "Archive entry", exact: true })
      .click();
    await page
      .locator('[data-component="confirm-dialog"] [data-part="confirm-accept"]')
      .click();
    await expect(panel).toHaveCount(0);
    await expect(
      neighbor.getByRole("textbox", {
        name: "Mandate & Focus Description",
        exact: true,
      }),
    ).toHaveValue("Keep this unsaved neighboring work");
    // Save the unrelated panel before reloading later in this scenario.
    await neighbor
      .getByRole("button", { name: "Save draft", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Draft saved");
    const publicResponse = await page.request.get("/api/v1/public/site");
    expect(
      (await publicResponse.json()).entries.some(
        (row: { id: string }) => row.id === entry.id,
      ),
    ).toBe(false);

    const writerPage = await writerContext.newPage();
    await writerPage.goto("/admin/content");
    await writerPage
      .getByRole("button", { name: "Teams", exact: true })
      .click();
    await expect(
      writerPage.locator(`[data-entry-key="${entry.id}"]`),
    ).toHaveCount(0);
    await writerPage.getByRole("button", { name: /^Archived \(/ }).click();
    const writerPanel = writerPage.locator(`[data-entry-key="${entry.id}"]`);
    await writerPanel.locator(":scope > summary").click();
    await expect(
      writerPanel.getByRole("button", { name: "Delete entry", exact: true }),
    ).toHaveCount(0);
    await expect(
      writerPanel.getByRole("button", { name: "Save draft", exact: true }),
    ).toBeDisabled();
    await writerPanel
      .getByRole("button", { name: "Restore from archive", exact: true })
      .click();
    await expect(writerPanel).toHaveCount(0);
    await writerPage.getByRole("button", { name: /^Active \(/ }).click();
    await expect(writerPanel).toBeVisible();

    await page.reload();
    await page.getByRole("button", { name: "Teams", exact: true }).click();
    await panel.locator(":scope > summary").click();
    await panel
      .getByRole("button", { name: "Delete entry", exact: true })
      .click();
    await page
      .locator('[data-component="confirm-dialog"] [data-part="confirm-cancel"]')
      .click();
    await expect(panel).toBeVisible();
    await panel
      .getByRole("button", { name: "Delete entry", exact: true })
      .click();
    await page
      .locator('[data-component="confirm-dialog"] [data-part="confirm-accept"]')
      .click();
    await expect(panel).toHaveCount(0);
    await page.getByRole("button", { name: /^Deleted \(/ }).click();
    await panel.locator(":scope > summary").click();
    await panel.locator(".content-history > summary").click();
    await expect(panel.locator(".content-history > details")).toHaveCount(2);
    await expect(
      panel
        .locator(".content-history > details")
        .first()
        .locator(":scope > summary"),
    ).toContainText("Published by owner@example.com");
    await expect(
      panel.getByRole("button", { name: "Save draft", exact: true }),
    ).toBeDisabled();
    await expect(
      panel.getByRole("button", { name: "Restore and publish", exact: true }),
    ).toHaveCount(0);
    await expect(
      panel
        .locator(".content-history")
        .getByRole("button", { name: /delete|remove/i }),
    ).toHaveCount(0);
    const deletedPublic = await page.request.get("/api/v1/public/site");
    expect(
      (await deletedPublic.json()).entries.some(
        (row: { id: string }) => row.id === entry.id,
      ),
    ).toBe(false);
    expect(
      (
        await writerContext.request.get(
          `/api/v1/admin/content/${entry.id}/revisions`,
        )
      ).status(),
    ).toBe(403);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: "test-results/screenshots/content-history-lifecycle.png",
      fullPage: true,
    });
  } finally {
    await writerContext.close();
  }
});

test("redesigned admin pages support search, safe actions, and responsive layouts", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  await openContent(page, context);
  await page.getByRole("link", { name: "Skip to workspace" }).focus();
  await expect(
    page.getByRole("link", { name: "Skip to workspace" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#admin-main")).toBeFocused();
  await db.query(
    "INSERT INTO inquiries(request_id,name,email,organization,audience,message,consent,source,ip_hash) VALUES($1,'Design Partner','partner@example.com','Research Collective','Partners',$2,true,'browser-test','fixture')",
    [
      randomUUID(),
      "We would love to explore a research collaboration.\nPlease share your availability for an introductory conversation.",
    ],
  );
  const failedJob = (
    await db.query(
      "INSERT INTO outbox_jobs(type,payload,status,attempts,last_error) VALUES('deploy','{}','failed',3,'The deployment provider was temporarily unavailable.') RETURNING id",
    )
  ).rows[0].id;
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const sections = [
    ["dashboard", "Overview"],
    ["content", "Content"],
    ["inquiries", "Inquiries"],
    ["admins", "Team access"],
    ["audit", "Activity log"],
    ["jobs", "Background jobs"],
  ];
  for (const [route, title] of sections) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto("/admin/" + route);
    await expect(
      page.getByRole("heading", { level: 1, name: title, exact: true }),
    ).toBeVisible();
    await expect(page.locator(".admin-loading")).toHaveCount(0);
    if (route === "content")
      await expect(
        page.getByRole("button", { name: "Add member", exact: true }),
      ).toBeVisible();
    await page.screenshot({
      path: `test-results/screenshots/admin-${route}-desktop.png`,
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      route + " must fit mobile",
    ).toBe(true);
    await page.screenshot({
      path: `test-results/screenshots/admin-${route}-mobile.png`,
      fullPage: true,
    });
  }
  await page.goto("/admin/inquiries");
  await page.getByLabel("Search this inquiry page").fill("Design Partner");
  const inquiry = page.locator(".admin-inquiry");
  await expect(inquiry).toHaveCount(1);
  await page.getByLabel("Filter by status").selectOption("archived");
  await expect(
    page.getByRole("heading", { name: "No matching inquiries" }),
  ).toBeVisible();
  await page.getByLabel("Filter by status").selectOption("all");
  await inquiry.getByLabel("Status", { exact: true }).selectOption("read");
  await expect(page.getByRole("status")).toContainText(
    "Inquiry status updated",
  );
  await inquiry.getByRole("button", { name: "Delete inquiry" }).click();
  await page
    .locator('[data-component="confirm-dialog"] [data-part="confirm-cancel"]')
    .click();
  await expect(inquiry).toHaveCount(1);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  expect((await download).suggestedFilename()).toBe("inquiries.csv");

  await page.goto("/admin/admins");
  await page.getByLabel("Google email").fill("design-editor@example.com");
  await page.getByRole("button", { name: "Send access invitation" }).click();
  await expect(page.getByRole("status")).toContainText("email queued");
  const invitation = page
    .locator(".admin-invitation")
    .filter({ hasText: "design-editor@example.com" });
  await expect(invitation).toBeVisible();
  await invitation.getByRole("button", { name: "Revoke invitation" }).click();
  await page
    .locator('[data-component="confirm-dialog"] [data-part="confirm-cancel"]')
    .click();
  await expect(invitation).toBeVisible();
  await invitation.getByRole("button", { name: "Revoke invitation" }).click();
  await page
    .locator('[data-component="confirm-dialog"] [data-part="confirm-accept"]')
    .click();
  await expect(invitation).toHaveCount(0);
  await expect(
    page
      .locator(".admin-member")
      .filter({ hasText: "owner@example.com" })
      .getByRole("button", { name: "Update access" }),
  ).toBeDisabled();

  await page.goto("/admin/audit");
  await page.getByLabel("Search this activity page").fill("invite-admin");
  await expect(page.locator(".admin-audit-event")).toHaveCount(1);
  await page.locator(".admin-audit-event > summary").click();
  await expect(
    page.getByRole("heading", { name: "Recorded event" }),
  ).toBeVisible();
  await page.goto("/admin/jobs");
  await page.getByLabel("Filter by status").selectOption("failed");
  const job = page.locator(".admin-job").filter({ hasText: failedJob });
  await job.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Retry queued");
  await expect(job).toHaveCount(0);
  await expect(page.getByLabel("Filter by status")).toHaveValue("failed");

  await page.goto("/admin/content?section=teams");
  await page.getByRole("button", { name: "Add team", exact: true }).click();
  await page
    .getByLabel("Practice Wing / Team Name", { exact: true })
    .fill("Keep this draft open");
  await page.getByLabel("Search teams").fill("unrelated-title");
  await expect(
    page.getByLabel("Practice Wing / Team Name", { exact: true }),
  ).toHaveValue("Keep this draft open");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page
    .locator('[data-component="confirm-dialog"] [data-part="confirm-accept"]')
    .click();
  await expect(page).toHaveURL(/\/admin\/login\?returnTo=/);
  expect(new URL(page.url()).searchParams.get("returnTo")).toBe(
    "/admin/content?section=teams",
  );
  await expect(
    page.getByRole("heading", { name: "Administrator sign in" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeEnabled();
  // Use a fresh fixture session for the following authorization regression.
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
  await page.screenshot({
    path: "test-results/screenshots/admin-login-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/screenshots/admin-login-mobile.png",
    fullPage: true,
  });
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
