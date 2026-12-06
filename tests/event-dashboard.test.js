import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import {
  containsDisallowedMarkup,
  DEFAULT_EVENT_EXTRA_FIELDS,
  validateDriveUrl,
  validateExtraFields,
} from "@kcf/contracts";
import {
  DASHBOARD_SEARCH_PLACEHOLDER,
  DOMAIN_FILTER_OPTIONS,
  filterRegistrationsByQuery,
  NOMINATION_STATUS_FILTER_OPTIONS,
  STATUS_FILTER_OPTIONS,
  YEAR_FILTER_OPTIONS,
} from "../apps/web/src/features/event/dashboard/dashboard.utils.js";

let vite;
before(async () => {
  vite = await createServer({
    root: fileURLToPath(new URL("../apps/web/", import.meta.url)),
    server: { middlewareMode: true, watch: null },
    appType: "custom",
  });
});
after(async () => {
  await vite?.close();
});

test("dashboard filter option lists and search placeholder match conventions", () => {
  assert.equal(DOMAIN_FILTER_OPTIONS[0].value, "");
  assert.equal(DOMAIN_FILTER_OPTIONS[0].label, "All domains");
  assert.equal(DOMAIN_FILTER_OPTIONS.length, 6);

  assert.equal(YEAR_FILTER_OPTIONS[0].value, "");
  assert.equal(YEAR_FILTER_OPTIONS[0].label, "All years");

  assert.equal(STATUS_FILTER_OPTIONS[0].value, "");
  assert.equal(NOMINATION_STATUS_FILTER_OPTIONS[0].value, "");

  assert.equal(DASHBOARD_SEARCH_PLACEHOLDER, "Search name, roll no., email...");
  assert.doesNotMatch(DASHBOARD_SEARCH_PLACEHOLDER, /code/i);
});

test("filterRegistrationsByQuery filters case-insensitively across student fields", () => {
  const rows = [
    {
      id: "1",
      fullName: "Satyam Agrawal",
      rollNo: "24051808",
      email: "24051808@kiit.ac.in",
      domain: "Marketing & Ops",
    },
    {
      id: "2",
      fullName: "Ananya Verma",
      rollNo: "23051234",
      email: "ananya@kiit.ac.in",
      domain: "Tech & Creative",
    },
  ];

  assert.equal(filterRegistrationsByQuery(rows, "").length, 2);
  assert.equal(filterRegistrationsByQuery(rows, "   ").length, 2);
  assert.deepEqual(
    filterRegistrationsByQuery(rows, "satyam").map((r) => r.id),
    ["1"],
  );
  assert.deepEqual(
    filterRegistrationsByQuery(rows, "23051234").map((r) => r.id),
    ["2"],
  );
  assert.deepEqual(
    filterRegistrationsByQuery(rows, "TECH").map((r) => r.id),
    ["2"],
  );
  assert.deepEqual(filterRegistrationsByQuery(rows, "nonexistent"), []);
  assert.deepEqual(filterRegistrationsByQuery(null, "test"), []);
});

test("shared DashboardControls and EventSelect render expected accessibility contracts", async () => {
  const {
    DashboardRefreshButton,
    DashboardSearchInput,
    DeleteIconButton,
    FeedbackBanner,
    MarkPresentButton,
  } = await vite.ssrLoadModule(
    "/src/features/event/dashboard/DashboardControls.jsx",
  );
  const { default: EventSelect } = await vite.ssrLoadModule(
    "/src/features/event/components/EventSelect.jsx",
  );

  const searchHtml = renderToStaticMarkup(
    React.createElement(DashboardSearchInput, {
      value: "",
      onChange: () => {},
      ariaLabel: "Search students",
    }),
  );
  assert.match(searchHtml, /type="search"/);
  assert.match(searchHtml, /Search name, roll no\., email\.\.\./);

  const refreshHtml = renderToStaticMarkup(
    React.createElement(DashboardRefreshButton, { onClick: () => {} }),
  );
  assert.match(refreshHtml, /Refresh/);
  assert.match(refreshHtml, /duration-\[750ms\]/);

  const markBtnHtml = renderToStaticMarkup(
    React.createElement(MarkPresentButton, { onClick: () => {} }),
  );
  assert.match(markBtnHtml, /Mark present/);
  assert.match(markBtnHtml, /hover:bg-emerald-500\/20/);

  const deleteHtml = renderToStaticMarkup(
    React.createElement(DeleteIconButton, {
      label: "Delete student",
      onClick: () => {},
    }),
  );
  assert.match(deleteHtml, /aria-label="Delete student"/);

  const errHtml = renderToStaticMarkup(
    React.createElement(FeedbackBanner, { type: "error", message: "Boom" }),
  );
  assert.match(errHtml, /role="alert"/);
  assert.match(errHtml, /Boom/);

  const emptyBannerHtml = renderToStaticMarkup(
    React.createElement(FeedbackBanner, { type: "error", message: "" }),
  );
  assert.equal(emptyBannerHtml, "");

  const selectHtml = renderToStaticMarkup(
    React.createElement(EventSelect, {
      id: "test-select",
      name: "domain",
      value: "",
      onChange: () => {},
      options: [{ value: "tech", label: "Tech" }],
      placeholder: "SELECT YOUR DOMAIN",
      invalid: true,
    }),
  );
  assert.match(selectHtml, /role="combobox"/);
  assert.match(selectHtml, /aria-invalid="true"/);
  assert.match(selectHtml, /SELECT YOUR DOMAIN/);
});

test("EventDashboardLoginPage, ProctorTerminalTab, and NominationsTab preserve UI contracts", async () => {
  const { default: EventDashboardLoginPage } = await vite.ssrLoadModule(
    "/src/features/event/pages/EventDashboardLoginPage.jsx",
  );
  const { default: ProctorTerminalTab } = await vite.ssrLoadModule(
    "/src/features/event/dashboard/ProctorTerminalTab.jsx",
  );
  const { default: NominationsTab } = await vite.ssrLoadModule(
    "/src/features/event/dashboard/NominationsTab.jsx",
  );

  const loginHtml = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: ["/event/dashboard/login"] },
      React.createElement(EventDashboardLoginPage),
    ),
  );
  assert.match(loginHtml, /data-page="event-dashboard-login"/);

  const proctorHtml = renderToStaticMarkup(
    React.createElement(ProctorTerminalTab, {
      actor: { id: "u1", name: "Office", role: "office" },
      formSchema: DEFAULT_EVENT_EXTRA_FIELDS,
      isOffice: true,
    }),
  );
  assert.match(proctorHtml, /role="switch"/);
  assert.match(proctorHtml, /Include already evaluated/);
  assert.match(proctorHtml, /Search name, roll no\., email\.\.\./);
  assert.match(proctorHtml, /Refresh/);
  assert.doesNotMatch(proctorHtml, /Export Evaluations CSV/);

  const nomHtml = renderToStaticMarkup(
    React.createElement(NominationsTab, { isOffice: true }),
  );
  assert.match(nomHtml, /Search name, roll no\., email\.\.\./);
  assert.match(nomHtml, /data-part="nominations-evaluated-list"/);
  assert.match(nomHtml, /data-part="nominations-selected-list"/);
  assert.doesNotMatch(nomHtml, /Import Selected CSV/);
  assert.doesNotMatch(nomHtml, /All statuses/);

  const nonOfficeNomHtml = renderToStaticMarkup(
    React.createElement(NominationsTab, { isOffice: false }),
  );
  assert.match(nonOfficeNomHtml, /Only office mail can send invite/);
  assert.match(nonOfficeNomHtml, /disabled=""/);
});

test("backend plain-text and Drive URL contracts block markup, link, and prototype injections", () => {
  assert.equal(containsDisallowedMarkup("Normal plain text 2026"), false);
  assert.equal(containsDisallowedMarkup("<script>alert(1)</script>"), true);
  assert.equal(
    containsDisallowedMarkup('<img src=x onerror="alert(1)">'),
    true,
  );
  assert.equal(containsDisallowedMarkup("javascript:alert(1)"), true);
  assert.equal(
    containsDisallowedMarkup("data:text/html;base64,PHNjcmlwdD4="),
    true,
  );

  assert.equal(validateDriveUrl("not a link"), null);
  assert.equal(validateDriveUrl("http://drive.google.com/file/d/123"), null);
  assert.equal(validateDriveUrl("https://evil.com/file/d/123"), null);
  assert.equal(validateDriveUrl("https://drive.google.com/"), null);
  assert.equal(
    validateDriveUrl("https://user:pass@drive.google.com/file/d/123"),
    null,
  );
  assert.equal(
    validateDriveUrl("https://drive.google.com/file/d/abc123/view"),
    "https://drive.google.com/file/d/abc123/view",
  );

  const protoCheck = validateExtraFields(
    { branch: "CSE", expectations: "Learn consulting", constructor: "bad" },
    DEFAULT_EVENT_EXTRA_FIELDS,
  );
  assert.equal(protoCheck.ok, false);

  const xssCheck = validateExtraFields(
    { branch: "<svg onload=alert(1)>", expectations: "Learn consulting" },
    DEFAULT_EVENT_EXTRA_FIELDS,
  );
  assert.equal(xssCheck.ok, false);
});

test("DatabaseOfflineView and dashboard-connection handle DB outages and cached CSV export", async () => {
  const {
    buildCachedSnapshotCsv,
    isConnectionOrDbError,
  } = await vite.ssrLoadModule(
    "/src/features/event/dashboard/dashboard-connection.js",
  );
  const { default: DatabaseOfflineView } = await vite.ssrLoadModule(
    "/src/features/event/dashboard/DatabaseOfflineView.jsx",
  );

  assert.equal(isConnectionOrDbError(new TypeError("Failed to fetch")), true);
  assert.equal(isConnectionOrDbError(Object.assign(new Error("DB down"), { status: 503 })), true);
  assert.equal(isConnectionOrDbError(Object.assign(new Error("Internal"), { status: 500 })), true);
  assert.equal(isConnectionOrDbError(Object.assign(new Error("Unauthorized"), { status: 401 })), false);
  assert.equal(isConnectionOrDbError(Object.assign(new Error("Not found"), { status: 404 })), false);

  const csv = buildCachedSnapshotCsv([
    {
      fullName: "=FormulaName",
      rollNo: "24051808",
      email: "24051808@kiit.ac.in",
      domain: "Marketing & Ops",
      yearOfStudy: "2nd Year",
      status: "registered",
      shortCode: "KCF-1234",
      source: "online",
    },
  ]);
  assert.match(csv, /^Name,Roll No\.,Email,Domain,/);
  assert.match(csv, /'=FormulaName,24051808,24051808@kiit\.ac\.in,Marketing & Ops/);

  const noCacheHtml = renderToStaticMarkup(
    React.createElement(DatabaseOfflineView, {
      reason: "Service unavailable",
      cachedCount: 0,
      onRetry: () => {},
    }),
  );
  assert.match(noCacheHtml, /data-component="event-db-offline"/);
  assert.match(noCacheHtml, /data-part="db-offline-retry"/);
  assert.doesNotMatch(noCacheHtml, /data-part="db-offline-export-csv"/);

  const withCacheHtml = renderToStaticMarkup(
    React.createElement(DatabaseOfflineView, {
      reason: "Service unavailable",
      cachedCount: 2,
      cachedAt: "2026-12-06T03:00:00.000Z",
      onRetry: () => {},
    }),
  );
  assert.match(withCacheHtml, /data-part="db-offline-retry"/);
  assert.match(withCacheHtml, /data-part="db-offline-export-csv"/);
  assert.match(withCacheHtml, /Export cached CSV \(2\)/);
});

test("upgraded form contracts enforce 5-11 digit rollNo, @kiit.ac.in walk-in email, and inquiry markup blocking", async () => {
  const {
    inquiryInput,
    isValidRollNo,
    rollNoSchema,
    walkInRegistrationSchema,
  } = await import("@kcf/contracts");

  assert.equal(isValidRollNo("12345"), true);
  assert.equal(isValidRollNo("24051808"), true);
  assert.equal(isValidRollNo("12345678901"), true);
  assert.equal(isValidRollNo("1234"), false);
  assert.equal(isValidRollNo("123456789012"), false);
  assert.equal(isValidRollNo("24CS1808"), false);
  assert.equal(rollNoSchema.safeParse("24051808").success, true);
  assert.equal(rollNoSchema.safeParse("ABC12345").success, false);

  const validWalkIn = walkInRegistrationSchema.safeParse({
    fullName: "Aarav Sharma",
    rollNo: "24051808",
    email: "24051808@kiit.ac.in",
    yearOfStudy: "2nd Year",
    domain: "Marketing & Ops",
    extraFields: { branch: "CSE", expectations: "Learn consulting" },
    markPresent: true,
    requestId: "11111111-1111-4111-8111-111111111111",
  });
  assert.equal(validWalkIn.success, true);

  const badEmailWalkIn = walkInRegistrationSchema.safeParse({
    fullName: "Aarav Sharma",
    rollNo: "24051808",
    email: "aarav@gmail.com",
    yearOfStudy: "2nd Year",
    domain: "Marketing & Ops",
    extraFields: {},
    markPresent: true,
    requestId: "11111111-1111-4111-8111-111111111111",
  });
  assert.equal(badEmailWalkIn.success, false);

  const badInquiry = inquiryInput.safeParse({
    name: "<b>Admin</b>",
    email: "visitor@example.com",
    organization: "",
    audience: "Partners",
    message: "Hello this is a test inquiry message",
    consent: true,
    source: "connect",
    website: "",
    turnstileToken: "tok",
    requestId: "11111111-1111-4111-8111-111111111111",
  });
  assert.equal(badInquiry.success, false);

  const goodInquiry = inquiryInput.safeParse({
    name: "  Priya Sen  ",
    email: "PRIYA@Example.com",
    organization: "Acme Corp",
    audience: "Partners",
    message: "Interested in partnering with KCF for a live project.",
    consent: true,
    source: "connect",
    website: "",
    turnstileToken: "tok",
    requestId: "11111111-1111-4111-8111-111111111111",
  });
  assert.equal(goodInquiry.success, true);
});

test("EventFeedbackCard, FeedbackTab, and eventFeedbackInputSchema enforce rating and security rules", async () => {
  const { eventFeedbackInputSchema } = await import("@kcf/contracts");
  const { default: EventFeedbackCard } = await vite.ssrLoadModule(
    "/src/features/event/components/EventFeedbackCard.jsx",
  );
  const { default: FeedbackTab } = await vite.ssrLoadModule(
    "/src/features/event/dashboard/FeedbackTab.jsx",
  );

  assert.equal(eventFeedbackInputSchema.safeParse({ rating: 5, comment: "Smooth flow!" }).success, true);
  assert.equal(eventFeedbackInputSchema.safeParse({ rating: 0, comment: "" }).success, false);
  assert.equal(eventFeedbackInputSchema.safeParse({ rating: 6, comment: "" }).success, false);
  assert.equal(eventFeedbackInputSchema.safeParse({ rating: 3.5, comment: "" }).success, false);
  assert.equal(eventFeedbackInputSchema.safeParse({ rating: 4, comment: "<script>alert(1)</script>" }).success, false);
  assert.equal(eventFeedbackInputSchema.safeParse({ rating: 4, comment: "javascript:alert(1)" }).success, false);
  assert.equal(eventFeedbackInputSchema.safeParse({ rating: 4, comment: "a".repeat(501) }).success, false);

  const cardHtml = renderToStaticMarkup(React.createElement(EventFeedbackCard));
  assert.match(cardHtml, /data-part="event-feedback-card"/);
  assert.match(cardHtml, /role="radiogroup"/);
  assert.equal((cardHtml.match(/role="radio"/g) || []).length, 5);
  assert.match(cardHtml, /maxLength="500"/);

  const tabHtml = renderToStaticMarkup(React.createElement(FeedbackTab));
  assert.match(tabHtml, /data-part="event-feedback-tab"/);
  assert.match(tabHtml, /Average Rating/);
  assert.match(tabHtml, /Rating Breakdown/);
});
