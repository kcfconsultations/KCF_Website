import assert from "node:assert/strict";
import { test } from "node:test";
import { selectMemberGroups } from "../apps/web/src/features/member-website/admin/pages/content/collection/member-selectors.js";
import { selectRecords } from "../apps/web/src/features/member-website/admin/pages/content/content-selectors.js";
import { makeEditor } from "../apps/web/src/features/member-website/admin/pages/settings/settings-model.js";
import { mergeSection } from "../apps/web/src/features/member-website/admin/pages/settings/settings-model.js";

test("member grouping preserves leadership order and membership in multiple teams", () => {
  const record = (id, payload) => ({
    key: id,
    entry: { id, slug: id, order: 0, payload },
  });
  const records = [
    record("vp", {
      name: "Vice",
      memberType: "leadership",
      role: "Vice President",
    }),
    record("president", {
      name: "President",
      memberType: "leadership",
      role: "President",
    }),
    record("member", {
      name: "Member",
      memberType: "executive",
      teamSlugs: ["a", "b"],
    }),
    record("unassigned", {
      name: "Other",
      memberType: "executive",
      teamSlugs: [],
    }),
  ];
  const teams = ["a", "b"].map((slug) => ({
    type: "team",
    slug,
    payload: { name: slug },
  }));
  const result = selectMemberGroups(records, teams);
  assert.deepEqual(
    result.leadershipRecords.map((r) => r.key),
    ["president", "vp"],
  );
  assert.deepEqual(
    result.practiceTeamSections.map((t) => t.members.map((r) => r.key)),
    [["member"], ["member"]],
  );
  assert.deepEqual(
    result.unassignedMembers.map((r) => r.key),
    ["unassigned"],
  );
});

test("search retains expanded local edits and excludes the member creation modal", () => {
  const entry = {
    id: "one",
    slug: "one",
    type: "member",
    order: 0,
    payload: { name: "Saved" },
  };
  const edited = { ...entry, payload: { name: "Unsaved" } };
  const result = selectRecords({
    rows: [entry],
    editors: {
      one: { entry: edited },
      modal: { entry: { ...entry, id: undefined, slug: "new" } },
    },
    section: { type: "member" },
    view: "active",
    expanded: { one: true },
    query: "no match",
    memberModalKey: "modal",
  });
  assert.equal(result.visibleRecords.length, 1);
  assert.equal(result.visibleRecords[0].entry.payload.name, "Unsaved");
  assert.equal(entry.payload.name, "Saved");
});

test("editing successive settings sections retains pending changes and an independent baseline", () => {
  const entry = {
    id: "site",
    payload: {
      eventCta: { url: "old" },
      socialLinks: [],
      footerContacts: [],
      unrelated: "preserved",
    },
  };
  const editor = makeEditor(entry);
  editor.entry.payload = mergeSection(
    editor.entry.payload,
    { url: "new" },
    "event",
  );
  editor.entry.payload = mergeSection(
    editor.entry.payload,
    { socialLinks: [{ name: "Social", url: "https://example.com" }] },
    "social",
  );
  assert.equal(editor.entry.payload.eventCta.url, "new");
  assert.equal(editor.entry.payload.socialLinks.length, 1);
  assert.equal(editor.entry.payload.unrelated, "preserved");
  assert.equal(editor.baseline.payload.eventCta.url, "old");
  assert.deepEqual(editor.baseline.payload.socialLinks, []);
});

test("selectRecords and selectMemberGroups defer group moves and re-sorting until draft is saved", () => {
  const teamTech = {
    id: "t-tech",
    type: "team",
    slug: "tech-advisory",
    order: 2,
    payload: { name: "Tech Advisory" },
  };
  const teamFinance = {
    id: "t-fin",
    type: "team",
    slug: "venture-finance",
    order: 1,
    payload: { name: "Venture Finance" },
  };
  const leaderSaved = {
    id: "m-lead",
    type: "member",
    slug: "aarav",
    order: 1,
    status: "published",
    payload: {
      name: "Aarav",
      role: "Vice-President",
      memberType: "leadership",
      teamSlugs: [],
    },
  };
  const execSaved = {
    id: "m-exec",
    type: "member",
    slug: "bina",
    order: 2,
    status: "draft",
    payload: {
      name: "Bina",
      role: "Executive",
      memberType: "executive",
      teamSlugs: ["tech-advisory"],
    },
  };
  const alumniSaved = {
    id: "m-alum",
    type: "member",
    slug: "chirag",
    order: 3,
    status: "published",
    payload: {
      name: "Chirag",
      role: "Analyst",
      memberType: "alumni",
      teamSlugs: [],
    },
  };

  const rows = [teamTech, teamFinance, leaderSaved, execSaved, alumniSaved];

  // Simulate unsaved edits: leadership -> executive, team change, alumni team assignment, order change.
  const editors = {
    "m-lead": {
      baseline: leaderSaved,
      entry: {
        ...leaderSaved,
        order: 99,
        payload: {
          ...leaderSaved.payload,
          memberType: "executive",
          teamSlugs: ["venture-finance"],
        },
      },
    },
    "m-exec": {
      baseline: execSaved,
      entry: {
        ...execSaved,
        order: 0,
        payload: {
          ...execSaved.payload,
          teamSlugs: ["venture-finance"],
          memberType: "senior-executive",
        },
      },
    },
    "m-alum": {
      baseline: alumniSaved,
      entry: {
        ...alumniSaved,
        payload: {
          ...alumniSaved.payload,
          teamSlugs: ["tech-advisory"],
        },
      },
    },
  };

  const unsavedRecords = selectRecords({
    rows,
    editors,
    section: { type: "member" },
    view: "active",
    expanded: { "m-lead": true, "m-exec": true, "m-alum": true },
    query: "",
  });

  // Sort order remains anchored to saved order (1, 2, 3), not unsaved order (99, 0, 3).
  assert.deepEqual(
    unsavedRecords.visibleRecords.map((r) => r.key),
    ["m-lead", "m-exec", "m-alum"],
  );

  const unsavedGroups = selectMemberGroups(unsavedRecords.visibleRecords, rows);

  // Teams are sorted deterministically by order (venture-finance order 1 before tech-advisory order 2).
  assert.deepEqual(
    unsavedGroups.practiceTeamSections.map((s) => s.team.slug),
    ["venture-finance", "tech-advisory"],
  );

  // Leadership member stays in leadership with live unsaved form payload while dirty.
  assert.deepEqual(
    unsavedGroups.leadershipRecords.map((r) => r.key),
    ["m-lead"],
  );
  assert.equal(
    unsavedGroups.leadershipRecords[0].entry.payload.memberType,
    "executive",
  );

  // Executive member stays in tech-advisory and alumni stays in generalAlumni until saved.
  assert.deepEqual(
    unsavedGroups.practiceTeamSections.find(
      (s) => s.team.slug === "tech-advisory",
    ).members.map((r) => r.key),
    ["m-exec"],
  );
  assert.deepEqual(
    unsavedGroups.practiceTeamSections.find(
      (s) => s.team.slug === "venture-finance",
    ).members.map((r) => r.key),
    [],
  );
  assert.deepEqual(unsavedGroups.alumniTeamSections, []);
  assert.deepEqual(
    unsavedGroups.generalAlumni.map((r) => r.key),
    ["m-alum"],
  );

  // Once saved (rows and baseline updated), members move into their new groups and sorted order.
  const savedRows = [
    teamTech,
    teamFinance,
    editors["m-lead"].entry,
    editors["m-exec"].entry,
    editors["m-alum"].entry,
  ];
  const savedEditors = {
    "m-lead": makeEditor(editors["m-lead"].entry),
    "m-exec": makeEditor(editors["m-exec"].entry),
    "m-alum": makeEditor(editors["m-alum"].entry),
  };

  const savedRecords = selectRecords({
    rows: savedRows,
    editors: savedEditors,
    section: { type: "member" },
    view: "active",
    expanded: { "m-lead": true, "m-exec": true, "m-alum": true },
    query: "",
  });
  const savedGroups = selectMemberGroups(savedRecords.visibleRecords, savedRows);

  assert.deepEqual(savedGroups.leadershipRecords, []);
  assert.deepEqual(
    savedGroups.practiceTeamSections.find(
      (s) => s.team.slug === "venture-finance",
    ).members.map((r) => r.key),
    ["m-exec", "m-lead"],
  );
  assert.deepEqual(
    savedGroups.alumniTeamSections.map((s) => ({
      slug: s.team.slug,
      keys: s.members.map((m) => m.key),
    })),
    [{ slug: "tech-advisory", keys: ["m-alum"] }],
  );
  assert.deepEqual(savedGroups.generalAlumni, []);
});
