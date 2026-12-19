import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import seed from "../apps/api/src/db/seed-content.json" with { type: "json" };
import { fileURLToPath } from "node:url";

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

async function render(module, props = {}) {
  const { default: Component } = await vite.ssrLoadModule(`/src/${module}.jsx`);
  return renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(Component, props)),
  );
}

async function renderAppAt(pathname) {
  const { default: App } = await vite.ssrLoadModule("/src/app/App.jsx");
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: [pathname] },
      createElement(App),
    ),
  );
}

test("extracted CMS forms render their populated domain controls", async () => {
  for (const [type, form, expected] of [
    ["member", "member/MemberEntryForm", "Skills &amp; Competencies"],
    ["team", "team/TeamEntryForm", "Practice Wing / Team Name"],
  ]) {
    const entry =
      type === "member"
        ? {
            type,
            slug: "member",
            order: 0,
            payload: {
              name: "Member",
              skills: ["Analysis"],
              projectCredits: ["Project"],
              placements: [],
            },
          }
        : {
            type,
            slug: "strategy",
            order: 0,
            payload: {
              name: "Strategy",
              description: "Strategy practice wing",
            },
          };
    const markup = await render(
      `features/member-website/admin/pages/content/forms/${form}`,
      { entry, onChange() {}, onAction() {} },
    );
    assert.ok(markup.includes(expected));
  }
});

function checkReferences(markup) {
  const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, "IDs must be unique");
  for (const match of markup.matchAll(
    /aria-(?:labelledby|describedby|controls)="([^"]+)"/g,
  )) {
    for (const id of match[1].split(/\s+/))
      assert.ok(ids.includes(id), `Missing ARIA target: ${id}`);
  }
}

test("home has one main landmark, a skip target, and valid ID references", async () => {
  const markup = await renderAppAt("/");
  assert.equal((markup.match(/<main\b/g) || []).length, 1);
  assert.equal((markup.match(/<h1\b/g) || []).length, 1);
  assert.match(markup, /href="#main-content"/);
  assert.match(markup, /data-page="home"/);
  assert.match(markup, /Katalyst Consulting Forum, KIIT/);
  assert.match(markup, /KCF KIIT is the Katalyst Consulting Forum at KIIT\./);
  checkReferences(markup);
});

test("home About path provides a complete static SSR document", async () => {
  const markup = await renderAppAt("/");
  assert.match(markup, /data-component="about-path"/);
  assert.match(markup, /id="about-section"/);
  assert.match(markup, /data-mode="static"/);
  for (const text of ['Consulting, decoded.', 'So… what is consulting?', 'Four tracks, one forum', 'The Next Move']) assert.ok(markup.includes(text));
  for (const removed of ['campus canteen', 'How a consultant thinks']) assert.ok(!markup.includes(removed));
  assert.doesNotMatch(markup, /docs\.google\.com\/forms/);
  assert.match(markup, /Meet the team/);
  assert.doesNotMatch(markup, /Explore cases/);
});

test("application routes render unique pages and crawlable navigation", async () => {
  const eventsMarkup = await renderAppAt("/events");
  const membersMarkup = await renderAppAt("/members");
  const casesMarkup = await renderAppAt("/cases");
  const missingMarkup = await renderAppAt("/missing-page");

  assert.match(eventsMarkup, /data-page="events"/);
  assert.doesNotMatch(eventsMarkup, /data-page="home"/);
  assert.match(eventsMarkup, /data-component="live-event-card"/);
  assert.match(eventsMarkup, /recruitment-live-banner\.webp/);
  assert.match(eventsMarkup, /Join the crew/);
  assert.match(eventsMarkup, /data-component="past-event-panoramic"/);
  assert.match(eventsMarkup, /Katadigm 1\.0/);
  assert.equal((eventsMarkup.match(/kcf\/events\/katadigm-1\//g) || []).length, 5);
  assert.match(eventsMarkup, /kcf\/events\/recruitment-live-banner\.webp/);
  assert.doesNotMatch(
    eventsMarkup,
    /PLACEHOLDER MEDIA|EDITION \/\/ 01|CASE DOSSIER|EVENT GALLERY|KCF EVENT ARCHIVE/,
  );
  assert.equal((eventsMarkup.match(/<h1\b/g) || []).length, 1);
  assert.match(membersMarkup, /data-page="members"/);
  assert.match(membersMarkup, /Meet Our/);
  assert.match(casesMarkup, /data-page="not-found"/);
  assert.match(missingMarkup, /data-page="not-found"/);

  for (const markup of [eventsMarkup, membersMarkup]) {
    assert.match(markup, /href="\/"/);
    assert.doesNotMatch(markup, /href="\/cases"/);
    assert.match(markup, /href="\/events"/);
    assert.match(markup, /href="\/members"/);
    assert.match(markup, /href="\/connect"/);
    checkReferences(markup);
  }
});

test("admin login renders without public navigation or intro screens", async () => {
  for (const pathname of ["/admin/login"]) {
    const markup = await renderAppAt(pathname);
    assert.match(markup, /data-component="admin-workspace"/);
    assert.match(markup, /Checking session/);
    assert.doesNotMatch(
      markup,
      /data-component="app-shell"|data-page="home"|id="main-content"/,
    );
    assert.equal((markup.match(/<main\b/g) || []).length, 1);
    checkReferences(markup);
  }
  const markup = await renderAppAt("/administrator");
  assert.match(markup, /data-page="not-found"/);
  assert.doesNotMatch(markup, /data-component="admin-workspace"/);
});

test("pillar cards expose four named native dialog triggers", async () => {
  const markup = await render("features/public-website/pages/home/PillarsGrid");
  assert.equal((markup.match(/<article\b/g) || []).length, 4);
  assert.equal((markup.match(/aria-haspopup="dialog"/g) || []).length, 4);
  assert.equal((markup.match(/data-part="open-details"/g) || []).length, 4);
  checkReferences(markup);
});

test("Members directory has a truthful empty state, omits FIC showcase, and hides empty teams", async () => {
  const emptyMarkup = await render(
    "features/public-website/pages/members/MembersPage",
  );
  assert.match(emptyMarkup, /data-page="members"/);
  assert.match(emptyMarkup, /Member profiles will appear here/);
  checkReferences(emptyMarkup);

  const { default: MembersPage } = await vite.ssrLoadModule(
    "/src/features/public-website/pages/members/MembersPage.jsx",
  );
  const { ContentProvider } = await vite.ssrLoadModule(
    "/src/features/public-website/content/ContentProvider.jsx",
  );
  const entries = [
    ...structuredClone(seed),
    {
      type: "team",
      slug: "strategy",
      order: 0,
      enabled: true,
      payload: { name: "Strategy Wing", description: "Strategy" },
    },
    {
      type: "team",
      slug: "empty-wing",
      order: 1,
      enabled: true,
      payload: { name: "Empty Wing", description: "Should stay hidden" },
    },
    {
      type: "member",
      slug: "faculty-patron",
      order: 0,
      enabled: true,
      payload: {
        name: "Dr. Faculty Patron",
        role: "Faculty in Charge",
        memberType: "fic",
        teamSlugs: ["empty-wing"],
        skills: [],
        projectCredits: [],
        placements: [],
      },
    },
    {
      type: "member",
      slug: "lead-president",
      order: 0,
      enabled: true,
      payload: {
        name: "Rohan President",
        role: "President",
        memberType: "leadership",
        teamSlugs: [],
        skills: [],
        projectCredits: [],
        placements: [],
      },
    },
    {
      type: "member",
      slug: "alice-consultant",
      order: 1,
      enabled: true,
      payload: {
        name: "Alice Consultant",
        role: "Senior Associate",
        memberType: "executive",
        teamSlugs: ["strategy"],
        skills: [],
        projectCredits: [],
        placements: [],
      },
    },
  ];
  const populatedMarkup = renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(
        ContentProvider,
        { initialEntries: entries },
        createElement(MembersPage),
      ),
    ),
  );
  assert.doesNotMatch(populatedMarkup, /fic-showcase|Dr\. Faculty Patron|Faculty in Charge/);
  assert.doesNotMatch(populatedMarkup, /\bGovernance\b/);
  assert.match(populatedMarkup, /The Executive[\s\S]*Board\./);
  assert.match(populatedMarkup, /Rohan President/);
  assert.match(populatedMarkup, /Strategy Wing/);
  assert.match(populatedMarkup, /Alice Consultant/);
  assert.doesNotMatch(populatedMarkup, /Empty Wing|No members assigned to this practice wing yet/);
  assert.equal((populatedMarkup.match(/data-component="team-section"/g) || []).length, 1);
  checkReferences(populatedMarkup);
});

test("ticker exposes 50 quotes and hides only its duplicate track", async () => {
  const markup = await render(
    "features/public-website/components/StockTickerBanner",
  );
  assert.equal((markup.match(/<li\b/g) || []).length, 100);
  assert.equal(
    (markup.match(/<li\b[^>]*aria-hidden="true"/g) || []).length,
    50,
  );
  assert.match(markup, /Static market snapshot/);
});

test("all public routes remove disabled event actions and use the configured enabled URL", async () => {
  const { default: App } = await vite.ssrLoadModule("/src/app/App.jsx");
  const { ContentProvider } = await vite.ssrLoadModule(
    "/src/features/public-website/content/ContentProvider.jsx",
  );
  for (const enabled of [false, true]) {
    const entries = structuredClone(seed);
    entries.find((e) => e.type === "site-settings").payload.eventCta = {
      enabled,
      label: "Fixture event",
      url: "https://example.com/fixture-event",
    };
    for (const pathname of ["/", "/events", "/members", "/connect"]) {
      const markup = renderToStaticMarkup(
        createElement(
          MemoryRouter,
          { initialEntries: [pathname] },
          createElement(
            ContentProvider,
            { initialEntries: entries },
            createElement(App),
          ),
        ),
      );
      if (enabled)
        assert.match(markup, /href="https:\/\/example.com\/fixture-event"/);
      else
        assert.doesNotMatch(
          markup,
          /fixture-event|Fixture event|Join The Event|data-event-action|data-event-container/,
        );
    }
  }
});

test("bundled outage content renders but event links fail closed", async () => {
  const markup = await renderAppAt("/");
  assert.match(markup, /data-component="home-hero"/);
  assert.doesNotMatch(markup, /href="https:\/\/docs.google.com\/forms/);
});

test("task workspace renders isolated shell without public navigation or intro screens", async () => {
  for (const pathname of ["/tasks/login", "/tasks/overview"]) {
    const markup = await renderAppAt(pathname);
    assert.match(markup, /data-component="tasks-workspace"/);
    assert.match(markup, /Checking member session/);
    assert.doesNotMatch(
      markup,
      /data-component="app-shell"|data-page="home"|id="main-content"/,
    );
    assert.equal((markup.match(/<main\b/g) || []).length, 1);
    checkReferences(markup);
  }
  const markup = await renderAppAt("/tasks-public-unknown");
  assert.match(markup, /data-page="not-found"/);
  assert.doesNotMatch(markup, /data-component="tasks-workspace"/);
});

test("isolated event microsite renders recruitment and dashboard routes without public shell leakage", async () => {
  const eventMarkup = await renderAppAt("/event");
  assert.match(eventMarkup, /data-component="event-microsite"/);
  assert.match(eventMarkup, /data-page="event-recruitment"/);
  assert.doesNotMatch(
    eventMarkup,
    /data-component="app-shell"|data-page="home"|data-component="admin-workspace"|data-component="tasks-workspace"/,
  );
  assert.equal((eventMarkup.match(/<main\b/g) || []).length, 1);
  assert.equal((eventMarkup.match(/<h1\b/g) || []).length, 1);
  assert.equal((eventMarkup.match(/data-role-id="/g) || []).length, 5);
  assert.match(eventMarkup, /Marketing &amp; Ops/);
  assert.match(eventMarkup, /Tech &amp; Creative/);
  assert.match(eventMarkup, /Event Management/);
  assert.match(eventMarkup, /data-component="event-faq"/);
  assert.equal((eventMarkup.match(/data-faq-id="/g) || []).length, 10);
  assert.match(eventMarkup, /data-component="event-join-dialog"/);
  assert.match(
    eventMarkup,
    /https:\/\/docs\.google\.com\/forms\/d\/e\/1FAIpQLSfQFJXhOLcwUgHFEX4qUtJZeeKxHgnxMF94MRB_RcNtzZGhTw\/viewform/,
  );
  assert.match(eventMarkup, /data-part="join-whatsapp-link"/);
  assert.doesNotMatch(eventMarkup, /data-component="event-application-dialog"/);
  assert.match(eventMarkup, /data-component="site-footer"/);
  assert.doesNotMatch(
    eventMarkup,
    /No perfect resumes|Pause ticker|PERSONNEL FILE: OPEN|Every branch welcome/,
  );
  checkReferences(eventMarkup);

  const dashboardMarkup = await renderAppAt("/event/dashboard");
  assert.match(dashboardMarkup, /data-component="event-microsite"/);
  assert.match(dashboardMarkup, /data-page="event-dashboard"/);
  assert.equal((dashboardMarkup.match(/<main\b/g) || []).length, 1);
  checkReferences(dashboardMarkup);

  const nonEventMarkup = await renderAppAt("/eventful");
  assert.match(nonEventMarkup, /data-page="not-found"/);
  assert.doesNotMatch(nonEventMarkup, /data-component="event-microsite"/);
});

test("MemberTopbar hides CMS admin button from members and exposes it when signed out or for owners/editors", async () => {
  const { buildTaskTopbarSwitchLink } = await vite.ssrLoadModule(
    "/src/features/member-website/tasks/config/navigation.js",
  );
  const signedOutLink = buildTaskTopbarSwitchLink(null);
  assert.equal(signedOutLink?.to, "/admin/login");
  const signedOutMarkup = await render(
    "features/member-website/layout/MemberTopbar",
    {
      user: null,
      switchLink: signedOutLink,
    },
  );
  assert.equal(signedOutMarkup.includes("CMS admin"), true);
  assert.equal(signedOutMarkup.includes('href="/admin/login"'), true);

  const memberUser = {
    id: "u1",
    name: "Member",
    email: "m@kiit.ac.in",
    role: "member",
  };
  const memberMarkup = await render(
    "features/member-website/layout/MemberTopbar",
    {
      user: memberUser,
      switchLink: buildTaskTopbarSwitchLink(memberUser),
    },
  );
  assert.equal(memberMarkup.includes("CMS admin"), false);
  assert.equal(memberMarkup.includes("Public website"), true);

  const editorUser = {
    id: "u2",
    name: "Editor",
    email: "e@kiit.ac.in",
    role: "editor",
  };
  const editorMarkup = await render(
    "features/member-website/layout/MemberTopbar",
    {
      user: editorUser,
      switchLink: buildTaskTopbarSwitchLink(editorUser),
    },
  );
  assert.equal(editorMarkup.includes("CMS admin"), true);

  const ownerUser = {
    id: "u3",
    name: "Owner",
    email: "o@kiit.ac.in",
    role: "owner",
  };
  const ownerMarkup = await render(
    "features/member-website/layout/MemberTopbar",
    {
      user: ownerUser,
      switchLink: buildTaskTopbarSwitchLink(ownerUser),
    },
  );
  assert.equal(ownerMarkup.includes("CMS admin"), true);
});

test("MemberTopbar renders Event dashboard link with switch styling only when enabled with HTTPS dashboardUrl", async () => {
  const { resolveEventDashboardUrl } = await vite.ssrLoadModule(
    "/src/features/member-website/hooks/useEventDashboardLink.js",
  );
  assert.equal(
    resolveEventDashboardUrl([
      {
        type: "site-settings",
        enabled: true,
        payload: {
          eventCta: {
            enabled: true,
            url: "https://recruitment.kcfkiit.in",
            dashboardUrl: "https://recruitment.kcfkiit.in/dashboard",
          },
        },
      },
    ]),
    "https://recruitment.kcfkiit.in/dashboard",
  );
  assert.equal(
    resolveEventDashboardUrl([
      {
        type: "site-settings",
        enabled: true,
        payload: {
          eventCta: {
            enabled: false,
            url: "https://recruitment.kcfkiit.in",
            dashboardUrl: "https://recruitment.kcfkiit.in/dashboard",
          },
        },
      },
    ]),
    null,
  );
  assert.equal(
    resolveEventDashboardUrl([
      {
        type: "site-settings",
        enabled: true,
        payload: {
          eventCta: {
            enabled: true,
            url: "https://recruitment.kcfkiit.in",
            dashboardUrl: "",
          },
        },
      },
    ]),
    null,
  );

  const visibleMarkup = await render(
    "features/member-website/layout/MemberTopbar",
    {
      user: { id: "u1", name: "Owner", email: "o@kiit.ac.in", role: "owner" },
      switchLink: {
        to: "/tasks/overview",
        label: "Task workspace",
        className: "admin-nav-link-tasks",
      },
      eventDashboardLink: {
        href: "https://recruitment.kcfkiit.in/dashboard",
        label: "Event dashboard",
        className: "member-nav-link-event-dashboard",
      },
    },
  );
  assert.equal(visibleMarkup.includes("Event dashboard"), true);
  assert.equal(
    visibleMarkup.includes('href="https://recruitment.kcfkiit.in/dashboard"'),
    true,
  );
  assert.equal(
    visibleMarkup.includes("member-nav-link-switch member-nav-link-event-dashboard"),
    true,
  );

  const hiddenMarkup = await render(
    "features/member-website/layout/MemberTopbar",
    {
      user: { id: "u1", name: "Owner", email: "o@kiit.ac.in", role: "owner" },
      eventDashboardLink: null,
    },
  );
  assert.equal(hiddenMarkup.includes("Event dashboard"), false);
});

test("MemberAccessDeniedCard renders member denial message and recovery actions", async () => {
  const { MemberAccessDeniedCard } = await vite.ssrLoadModule(
    "/src/features/member-website/layout/MemberAuthGate.jsx",
  );
  const markup = renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: ["/admin/dashboard"] },
      createElement(MemberAccessDeniedCard, {
        mainId: "admin-main",
        email: "member@kiit.ac.in",
        workspaceTo: "/tasks/overview",
        workspaceLabel: "Open task workspace",
        onSignOut: () => {},
      }),
    ),
  );
  assert.match(markup, /role="alert"/);
  assert.match(markup, /Administrator access required/);
  assert.match(markup, /member@kiit\.ac\.in/);
  assert.match(markup, /href="\/tasks\/overview"/);
  assert.match(markup, /Sign out &amp; switch account/);
});

test("shared MemberSidebar renders official KCF logo for both admin and task configurations", async () => {
  const { buildAdminSidebarGroups } = await vite.ssrLoadModule(
    "/src/features/member-website/admin/config/navigation.js",
  );
  const { buildTaskSidebarGroups } = await vite.ssrLoadModule(
    "/src/features/member-website/tasks/config/navigation.js",
  );

  const adminMarkup = await render(
    "features/member-website/layout/MemberSidebar",
    {
      brandCaption: "Administration",
      homeTo: "/admin/dashboard",
      navLabel: "Admin sections",
      groups: buildAdminSidebarGroups(true),
      activeKey: "dashboard",
      user: { email: "admin@kcf.in", role: "owner" },
    },
  );
  assert.match(adminMarkup, /src="\/kcf-logo\.png"/);
  assert.match(adminMarkup, /aria-label="Admin sections"/);

  const tasksMarkup = await render(
    "features/member-website/layout/MemberSidebar",
    {
      brandCaption: "Tasks & Points",
      homeTo: "/tasks/overview",
      navLabel: "Task workspace sections",
      groups: buildTaskSidebarGroups({
        isOwner: false,
        canAssign: false,
        actionNeededCount: 3,
      }),
      activeKey: "overview",
      user: { email: "member@kcf.in", role: "member" },
    },
  );
  assert.match(tasksMarkup, /src="\/kcf-logo\.png"/);
  assert.match(tasksMarkup, /aria-label="Task workspace sections"/);
  assert.match(tasksMarkup, /class="member-nav-count">3</);
});

test("MemberTopbar renders accessible workspace theme toggle and boxless navigation for both panels", async () => {
  const { buildTaskTopbarSwitchLink } = await vite.ssrLoadModule(
    "/src/features/member-website/tasks/config/navigation.js",
  );
  const adminTopbar = await render(
    "features/member-website/layout/MemberTopbar",
    {
      user: { id: "u_admin", email: "admin@kcf.in", role: "owner" },
      breadcrumbCurrent: "Overview",
      switchLink: {
        to: "/tasks/overview",
        label: "Task workspace",
        className: "admin-nav-link-tasks",
      },
    },
  );
  assert.match(adminTopbar, /class="workspace-theme-toggle"/);
  assert.match(adminTopbar, /aria-label="Switch to (?:dark|light) mode"/);
  assert.match(adminTopbar, /member-nav-link-switch admin-nav-link-tasks/);
  assert.match(adminTopbar, /member-nav-link-public/);

  const editorUser = {
    id: "u_editor",
    email: "editor@kcf.in",
    role: "editor",
  };
  const taskTopbar = await render(
    "features/member-website/layout/MemberTopbar",
    {
      user: editorUser,
      breadcrumbCurrent: "Tasks",
      switchLink: buildTaskTopbarSwitchLink(editorUser),
    },
  );
  assert.match(taskTopbar, /class="workspace-theme-toggle"/);
  assert.match(taskTopbar, /aria-label="Switch to (?:dark|light) mode"/);
  assert.match(taskTopbar, /member-nav-link-switch tasks-nav-link-cms/);
  assert.match(taskTopbar, /member-nav-link-public/);
});

test("shared RedirectLink and Button primitives expose semantic variants and directional arrow metadata", async () => {
  const accentLink = await render(
    "features/member-website/components/RedirectLink",
    {
      to: "/admin/content",
      variant: "accent",
      children: "Manage content",
    },
  );
  assert.match(
    accentLink,
    /class="member-redirect-link member-redirect-accent"/,
  );
  assert.match(accentLink, /data-arrow="right"/);
  assert.match(accentLink, /href="\/admin\/content"/);

  const rowLink = await render(
    "features/member-website/components/RedirectLink",
    {
      to: "/admin/content",
      variant: "row",
      arrow: "external",
      children: "Manage content",
    },
  );
  assert.match(rowLink, /member-redirect-row/);
  assert.match(rowLink, /data-arrow="external"/);

  const extPill = await render(
    "features/member-website/components/RedirectLink",
    {
      href: "https://docs.google.com/document/d/demo",
      variant: "pill",
      external: true,
      children: "Strategy Deck",
    },
  );
  assert.match(extPill, /member-redirect-pill/);
  assert.match(extPill, /target="_blank"/);
  assert.match(extPill, /rel="noopener noreferrer"/);

  const primaryBtn = await render("features/member-website/components/Button", {
    variant: "primary",
    children: "Save changes",
  });
  assert.match(primaryBtn, /class="member-btn member-btn-primary"/);
});

test("three-tier member-website components preserve admin, task, and accessibility contracts", async () => {
  const adminStat = await render(
    "features/member-website/components/StatCard",
    {
      to: "/admin/inquiries",
      label: "New inquiries",
      value: 4,
      detail: "Needs reply",
      attention: true,
    },
  );
  assert.match(adminStat, /href="\/admin\/inquiries"/);
  assert.match(
    adminStat,
    /class="member-stat-card dashboard-stat needs-attention"/,
  );
  assert.match(adminStat, /dashboard-stat-title/);

  const taskStat = await render("features/member-website/components/StatCard", {
    label: "Late submissions",
    value: 2,
    danger: true,
    detail: "Past deadline",
  });
  assert.match(taskStat, /<article class="member-stat-card tasks-stat-card"/);
  assert.match(taskStat, /<strong class="is-danger">2<\/strong>/);

  const dashboardPanel = await render(
    "features/member-website/admin/components/DashboardPanel",
    {
      headingId: "panel-demo",
      title: "Published settings",
      footerLink: {
        to: "/admin/content/site-settings",
        label: "Edit settings",
      },
      children: "Panel body",
    },
  );
  assert.match(dashboardPanel, /aria-labelledby="panel-demo"/);
  assert.match(dashboardPanel, /href="\/admin\/content\/site-settings"/);
  checkReferences(dashboardPanel);

  const toolbar = await render(
    "features/member-website/admin/components/AdminToolbar",
    {
      countLabel: "12 of 24",
      children: "Filter input",
    },
  );
  assert.match(toolbar, /class="admin-toolbar"/);
  assert.match(toolbar, /12 of 24/);

  const instantBadge = await render(
    "features/member-website/tasks/components/AllocationModeBadge",
    { autoAwardPoints: true, maxPoints: 40 },
  );
  assert.match(instantBadge, /Instant completion job/);
  assert.match(instantBadge, /tone-instant/);

  const taskCard = await render(
    "features/member-website/tasks/components/TaskCard",
    {
      title: "Quarterly Strategy Deck",
      pointsLabel: "Max 80 pts",
      meta: "Assigned to 3 members",
    },
  );
  assert.match(taskCard, /<li class="tasks-card">/);
  assert.match(taskCard, /<h2>Quarterly Strategy Deck<\/h2>/);
  assert.match(taskCard, /Max 80 pts/);

  const reportTable = await render(
    "features/member-website/tasks/pages/reports/MemberReliabilityTable",
    {
      month: "2026-11",
      members: [
        {
          userId: "u1",
          name: "Aarav Sharma",
          email: "aarav@kiit.ac.in",
          role: "member",
          monthPoints: 105,
          manualAdjustments: 0,
          completedCount: 2,
          assignedCount: 2,
          onTimeRatePercent: 100,
          lateSubmissionsCount: 0,
          overdueCount: 0,
          qualityPercent: 85,
        },
      ],
      onInspectMember: () => {},
      onAdjustMember: () => {},
    },
  );
  assert.match(reportTable, /aria-label="Inspect Aarav Sharma"/);
  assert.match(reportTable, /aria-label="Adjust Aarav Sharma"/);
  checkReferences(reportTable);
});
