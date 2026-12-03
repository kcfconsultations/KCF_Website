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
  assert.ok(DOMAIN_FILTER_OPTIONS.length >= 8);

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
      domain: "Operations",
    },
    {
      id: "2",
      fullName: "Ananya Verma",
      rollNo: "23051234",
      email: "ananya@kiit.ac.in",
      domain: "Tech",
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
