import { test, expect, type BrowserContext } from "@playwright/test";
import { createHmac, randomUUID } from "node:crypto";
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
let ownerCookie: string;
let memberCookie: string;

const dbName = "kcf_tasks_e2e_" + randomUUID().replaceAll("-", "");
const base =
  process.env.TEST_DATABASE_URL ||
  "postgresql://kcf:local-development-only@localhost:5432/kcf";
const pool = new pg.Pool({ connectionString: base });

function signToken(token: string) {
  return encodeURIComponent(
    token +
      "." +
      createHmac("sha256", config.BETTER_AUTH_SECRET)
        .update(token)
        .digest("base64"),
  );
}

async function loginAs(context: BrowserContext, cookieValue: string) {
  await context.clearCookies();
  await context.addCookies([
    {
      name: "better-auth.session_token",
      value: cookieValue,
      url: "http://127.0.0.1:5175",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

test.beforeAll(async () => {
  await pool.query(`CREATE DATABASE "${dbName}"`);
  const url = new URL(base);
  url.pathname = "/" + dbName;
  const connection = new pg.Pool({ connectionString: url.href });
  await migrate(drizzle(connection), {
    migrationsFolder: fileURLToPath(
      new URL("../../apps/api/db/migrations", import.meta.url),
    ),
  });
  await connection.end();
  db = createDatabase(url.href);
  await seedDatabase(db);
  if (!config.origins.includes("http://127.0.0.1:5175")) {
    config.origins.push("http://127.0.0.1:5175");
  }
  config.BETTER_AUTH_URL = "http://127.0.0.1:3011";
  auth = createAuth(db, url.href);
  const app = createApp(db, auth, async () => {});
  server = app.listen(3011, "127.0.0.1");

  await db.query(
    `INSERT INTO "user"(id, name, email, "emailVerified", role, disabled)
     VALUES
       ('qa-owner', 'QA Owner', 'owner@example.com', true, 'owner', false),
       ('qa-member', 'QA Member', 'member@example.com', true, 'member', false)`,
  );

  const ownerToken = randomUUID();
  const memberToken = randomUUID();
  await db.query(
    `INSERT INTO session(id, token, "userId", "expiresAt")
     VALUES
       ($1, $2, 'qa-owner', now() + interval '1 day'),
       ($3, $4, 'qa-member', now() + interval '1 day')`,
    [randomUUID(), ownerToken, randomUUID(), memberToken],
  );
  ownerCookie = signToken(ownerToken);
  memberCookie = signToken(memberToken);
});

test.afterAll(async () => {
  if (server)
    await new Promise<void>((resolve) => server.close(() => resolve()));
  await auth?.close();
  await db?.close();
  if (/^kcf_tasks_e2e_[a-f0-9]+$/.test(dbName)) {
    await pool.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
  }
  await pool.end();
});

test("member isolation: denied on /admin with link to /tasks/overview and blocked from coordinator sections", async ({
  page,
  context,
}) => {
  await page.goto("/tasks/my-tasks");
  await expect(page).toHaveURL(/\/tasks\/login\?returnTo=/);

  await loginAs(context, memberCookie);
  await page.goto("/admin/dashboard");
  await expect(
    page.getByRole("heading", { name: "Administrator access required" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Open task workspace" }).click();
  await expect(page).toHaveURL(/\/tasks\/overview$/);

  await page.goto("/tasks/reports");
  await expect(
    page.getByRole("heading", { name: "Restricted workspace section" }),
  ).toBeVisible();
});

test("end-to-end task assignment, instant vs evaluatory completion, monthly report, and mobile layout", async ({
  page,
  context,
}) => {
  // 1. Owner assigns one Instant task (40 pts) and one Evaluatory task (80 pts)
  await loginAs(context, ownerCookie);
  await page.goto("/tasks/manage");
  await expect(
    page.getByRole("heading", { name: "Assign & manage" }),
  ).toBeVisible();

  await page.getByLabel("Task title").fill("Instant Benchmark Check");
  await page
    .getByLabel("Task description & acceptance criteria")
    .fill("Share 3 key metrics from the quarterly benchmark.");
  await page.getByLabel("Max points").fill("40");
  await page.getByLabel("Instant point allocation").check();
  await page.getByRole("button", { name: /Select all/i }).click();
  await page.getByRole("button", { name: /Assign task/i }).click();
  await expect(page.getByRole("status")).toContainText(
    'Assigned "Instant Benchmark Check"',
  );

  await page.getByLabel("Task title").fill("Evaluatory Strategy Memo");
  await page
    .getByLabel("Task description & acceptance criteria")
    .fill("Draft a 2-page GTM strategy memo.");
  await page.getByLabel("Max points").fill("80");
  await page.getByLabel("Instant point allocation").uncheck();
  await page.getByRole("button", { name: /Select all/i }).click();
  await page.getByRole("button", { name: /Assign task/i }).click();
  await expect(page.getByRole("status")).toContainText(
    'Assigned "Evaluatory Strategy Memo"',
  );

  // 2. Member completes both tasks
  await loginAs(context, memberCookie);
  await page.goto("/tasks/my-tasks");
  await expect(page.getByText("Instant completion job")).toBeVisible();
  await expect(page.getByText("Evaluatory review job")).toBeVisible();

  // Submit Instant task -> auto-allocates 40 pts
  const instantCard = page
    .locator(".tasks-card")
    .filter({ hasText: "Instant Benchmark Check" });
  await instantCard
    .getByRole("button", { name: "Mark complete & submit" })
    .click();
  await page
    .getByLabel("Completion notes / summary")
    .fill("Metrics verified and attached.");
  await page
    .getByRole("button", { name: "Complete & claim 40 pts" })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "40 points were allocated immediately",
  );

  // Submit Evaluatory task -> enters Waiting for evaluation
  const evalCard = page
    .locator(".tasks-card")
    .filter({ hasText: "Evaluatory Strategy Memo" });
  await evalCard
    .getByRole("button", { name: "Mark complete & submit" })
    .click();
  await page
    .getByLabel("Completion notes / summary")
    .fill("GTM memo ready for review.");
  await page
    .getByLabel("Link 1 label")
    .fill("Memo Doc");
  await page
    .getByLabel("Link 1 HTTPS URL")
    .fill("https://docs.google.com/document/d/gtm-memo");
  await page.getByRole("button", { name: "Submit deliverable" }).click();
  await expect(page.getByRole("status")).toContainText(
    "waiting for evaluation",
  );

  // Overview shows 40 current-month points upfront
  await page.goto("/tasks/overview");
  await expect(page.locator(".tasks-points-value strong")).toHaveText("40");

  // 3. Owner evaluates the Evaluatory task (awards 65/80 pts) & checks Monthly Report
  await loginAs(context, ownerCookie);
  await page.goto("/tasks/reviews");
  const reviewCard = page
    .locator(".tasks-card")
    .filter({ hasText: "Evaluatory Strategy Memo" });
  await reviewCard.getByLabel(/Points to allocate/).fill("65");
  await reviewCard
    .getByLabel("Evaluator feedback / revision instructions")
    .fill("Clear synthesis; expand pricing sensitivity next iteration.");
  await reviewCard
    .getByRole("button", { name: "Approve & allocate 65 pts" })
    .click();
  await expect(page.getByRole("status")).toContainText("allocated 65 points");

  // Monthly report shows 105 total points (40 + 65)
  await page.goto("/tasks/reports");
  await expect(
    page.getByRole("heading", { name: "Monthly reports" }),
  ).toBeVisible();
  await expect(page.locator(".tasks-report-kpis")).toContainText("105");

  // Mobile viewport check at 390x844
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
});
