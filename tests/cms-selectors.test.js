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
