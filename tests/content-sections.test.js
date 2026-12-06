import { sectionFields, mergeSection } from "../apps/web/src/features/member-website/admin/pages/settings/settings-model.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import seed from "../apps/api/src/db/seed-content.json" with { type: "json" };
import { editableCollections, contentSections, entryStatus, entryTitle } from "../apps/web/src/features/member-website/admin/pages/content/content-sections.js";
import { entryDirty, entryChanged } from "../apps/web/src/features/member-website/admin/lib/editor-state.js";
import { resolveEntryState, resolveRevisionVisualState } from "../apps/web/src/features/member-website/admin/lib/entry-state.js";
import { editableEntry } from "../apps/web/src/features/member-website/admin/pages/content/content-model.js";
import { settingsSections } from "../apps/web/src/features/member-website/admin/pages/settings/settings-sections.js";
import { entryDirty as settingsEntryDirty } from "../apps/web/src/features/member-website/admin/lib/editor-state.js";
import { socialLinks } from "../apps/web/src/features/public-website/lib/social-links.js";
import { createStructuredData } from "../apps/web/src/features/public-website/lib/seo.js";
import { resolvePublicContent } from "../apps/web/src/features/public-website/content/static-content.js";
import staticSeed from "../apps/web/src/features/public-website/content/published-seed.json" with { type: "json" };

const settings = seed.find((entry) => entry.type === "site-settings").payload;

test("older API settings cannot crash route metadata after the content refresh", () => {
  const staticSettings = staticSeed.find(
    (entry) => entry.type === "site-settings",
  ).payload;
  const entries = structuredClone(staticSeed);
  const legacy = entries.find((entry) => entry.type === "site-settings").payload;
  delete legacy.socialLinks;
  delete legacy.footerContacts;
  delete legacy.footerTag;
  const resolved = resolvePublicContent(entries).find(
    (entry) => entry.type === "site-settings",
  ).payload;
  assert.deepEqual(resolved.socialLinks, staticSettings.socialLinks);
  assert.deepEqual(resolved.footerContacts, staticSettings.footerContacts);
  assert.equal(resolved.footerTag, staticSettings.footerTag);
  const route = entries.find((entry) => entry.type === "page").payload;
  const organization = createStructuredData(route, resolved)["@graph"][0];
  assert.deepEqual(
    organization.sameAs,
    staticSettings.socialLinks.map((link) => link.url),
  );
  assert.deepEqual(createStructuredData(route, legacy)["@graph"][0].sameAs, []);
  legacy.socialLinks = [];
  assert.deepEqual(resolvePublicContent(entries).find(
    (entry) => entry.type === "site-settings",
  ).payload.socialLinks, []);
});

test("site settings navigation defines four direct forms and one collection", () => {
  assert.deepEqual(
    settingsSections.map((section) => section.label),
    [
      "Join the event",
      "Social links",
      "Footer",
      "Ticker settings",
      "Radar hotspots",
    ],
  );
  assert.deepEqual(
    settingsSections
      .filter((section) => section.direct)
      .map((section) => section.key),
    ["event", "social", "footer", "ticker"],
  );
  assert.equal(new Set(settingsSections.map((section) => section.key)).size, 5);
});

test("content navigation defines two collection entities", () => {
  assert.deepEqual(
    contentSections.map((section) => section.label),
    ["Members", "Teams"],
  );
  assert.deepEqual(
    contentSections.map((section) => section.key),
    ["members", "teams"],
  );
  assert.equal(new Set(contentSections.map((section) => section.key)).size, 2);
});

test("editor baselines are independent and track new, changed and restored entries", () => {
  const source = {
    type: "team",
    slug: "strategy-wing",
    order: 0,
    enabled: true,
    payload: {
      name: "Strategy Wing",
      description: "Core strategy team",
    },
    id: "fixture",
    status: "published",
  };
  const editor = {
    entry: editableEntry(source),
    baseline: editableEntry(source),
  };
  assert.equal(entryDirty(editor), false);
  assert.equal(entryChanged(editor), false);
  editor.entry.payload.name = "Local change";
  assert.equal(entryDirty(editor), true);
  assert.equal(entryChanged(editor), true);
  assert.notEqual(source.payload.name, "Local change");
  assert.equal(entryTitle(editor.entry), "Local change");
  editor.entry = editableEntry(editor.baseline);
  assert.equal(entryDirty(editor), false);
  assert.equal(entryChanged(editor), false);
  editor.entry.order += 1;
  assert.equal(entryDirty(editor), true);
  assert.equal(entryChanged(editor), true);
  assert.equal(entryStatus(source), "Published");
  assert.equal(
    entryStatus({ ...source, status: "draft" }),
    "Saved draft (unpublished)",
  );
  assert.equal(
    entryDirty({ ...editor, entry: { ...source, id: undefined } }),
    true,
  );
  assert.equal(
    entryChanged({ entry: editableEntry(source), baseline: editableEntry(source) }),
    false,
  );
  assert.equal(
    entryChanged({
      entry: { ...editableEntry(source), payload: { ...source.payload, name: "New" } },
      baseline: editableEntry(source),
    }),
    true,
  );
  assert.equal(entryDirty(null), false);
  assert.equal(entryDirty({ busy: false }), false);
  assert.equal(entryChanged({ busy: false }), false);
  assert.equal(settingsEntryDirty(null), false);
  assert.equal(settingsEntryDirty({ busy: false }), false);
});

test("Content omits page editors and exposes each shared setting only once", () => {
  for (const type of [
    "page",
    "connect-page",
    "member-page",
    "site-settings",
    "home",
    "pillar",
    "marquee-item",
  ])
    assert.ok(!editableCollections.includes(type));
  const general = sectionFields(settings, "collections");
  for (const key of [
    "footerDescription",
    "footerTag",
    "footerContacts",
    "email",
    "socialLinks",
  ])
    assert.ok(!(key in general));
  assert.deepEqual(general, {});
  assert.deepEqual(sectionFields(settings, "event"), settings.eventCta);
  assert.deepEqual(sectionFields(settings, "social"), {
    socialLinks: settings.socialLinks,
  });
  assert.deepEqual(sectionFields(settings, "footer"), {
    footerContacts: settings.footerContacts,
  });
});

test("section edits preserve every unrelated field and share social names and URLs", () => {
  for (const section of ["event", "social", "footer"])
    assert.deepEqual(
      mergeSection(settings, sectionFields(settings, section), section),
      settings,
    );
  const links = [
    { name: "Our LinkedIn", url: "https://example.com/linkedin" },
    { name: "YouTube", url: "https://example.com/youtube" },
  ];
  const updated = mergeSection(settings, { socialLinks: links }, "social");
  assert.deepEqual(updated, {
    ...settings,
    socialLinks: links,
  });
  assert.deepEqual(socialLinks(updated), links);
  const footer = sectionFields(settings, "footer");
  footer.footerContacts = [
    { label: "Email", text: "kcf@example.com", url: "" },
    { label: "Contact", text: "Direct contact", url: "/connect" },
  ];
  assert.deepEqual(mergeSection(settings, footer, "footer"), {
    ...settings,
    footerContacts: footer.footerContacts,
  });
});

test("fixed content ignores CMS edits while social, footer contacts and event stay mutable", () => {
  const entries = structuredClone(staticSeed);
  for (const entry of entries.filter((e) =>
    ["home", "pillar", "marquee-item"].includes(e.type),
  )) {
    entry.payload = { title: "Unexpected CMS override" };
    entry.enabled = false;
  }
  const site = entries.find((e) => e.type === "site-settings").payload;
  site.name = "Unexpected brand override";
  site.copy.notFoundTitle = "Unexpected copy override";
  site.footerTag = "Editable footer override attempt";
  site.footerContacts = [
    { label: "Email", text: "kcf@example.com", url: "" },
  ];
  site.socialLinks = [
    { name: "Community", url: "https://example.com/social" },
  ];
  site.eventCta = {
    label: "Join Recruitment",
    enabled: false,
    url: "https://example.com/event",
  };
  const resolved = resolvePublicContent(entries);
  for (const type of ["home", "pillar", "marquee-item"])
    assert.deepEqual(
      resolved.filter((e) => e.type === type),
      staticSeed.filter((e) => e.type === type),
    );
  const result = resolved.find((e) => e.type === "site-settings").payload;
  const fixed = staticSeed.find((e) => e.type === "site-settings").payload;
  assert.equal(result.name, fixed.name);
  assert.equal(result.copy.notFoundTitle, fixed.copy.notFoundTitle);
  // Legal Attribution and footerTag remain strictly static from source control
  assert.equal(result.footerTag, fixed.footerTag);
  assert.equal(result.eventCta.label, "Join Recruitment");
  assert.equal(result.eventCta.enabled, false);
  assert.equal(result.eventCta.url, "https://example.com/event");
  assert.deepEqual(result.footerContacts, [
    { label: "Email", text: "kcf@example.com", url: "" },
  ]);
  assert.deepEqual(result.socialLinks, [
    { name: "Community", url: "https://example.com/social" },
  ]);
  assert.deepEqual(resolvePublicContent(resolved), resolved);
  assert.equal(
    resolvePublicContent([]).find((e) => e.type === "site-settings").payload
      .eventCta.enabled,
    false,
  );
});

test("resolveEntryState and resolveRevisionVisualState differentiate published from non-published states", () => {
  const published = {
    id: "entry-1",
    slug: "alex",
    status: "published",
    order: 1,
    enabled: true,
    payload: { name: "Alex" },
  };
  const draft = { ...published, status: "draft" };
  const unpublished = { ...published, status: "unpublished" };
  const archived = { ...published, archived_at: "2026-01-01T00:00:00Z" };
  const deleted = { ...published, deleted_at: "2026-01-01T00:00:00Z" };

  assert.deepEqual(
    resolveEntryState(published, {
      entry: editableEntry(published),
      baseline: editableEntry(published),
    }),
    {
      baseState: "published",
      visualState: "published",
      dirty: false,
      isPublishedNormal: true,
      baseLabel: "Published",
      label: "Published",
    },
  );

  assert.deepEqual(
    resolveEntryState(draft, {
      entry: editableEntry(draft),
      baseline: editableEntry(draft),
    }),
    {
      baseState: "saved-unpublished",
      visualState: "saved-unpublished",
      dirty: false,
      isPublishedNormal: false,
      baseLabel: "Saved draft (unpublished)",
      label: "Saved draft (unpublished)",
    },
  );

  const editedDraft = editableEntry(draft);
  editedDraft.payload.name = "Alex Edited";
  assert.deepEqual(
    resolveEntryState(editedDraft, {
      entry: editedDraft,
      baseline: editableEntry(draft),
    }),
    {
      baseState: "saved-unpublished",
      visualState: "unsaved",
      dirty: true,
      isPublishedNormal: false,
      baseLabel: "Saved draft (unpublished)",
      label: "Saved draft (unpublished) · Unsaved changes",
    },
  );

  assert.equal(resolveEntryState({ ...published, id: undefined }).visualState, "unsaved");
  assert.equal(resolveEntryState({ ...published, id: undefined }).label, "Not saved");
  assert.equal(resolveEntryState(unpublished).visualState, "unpublished");
  assert.equal(resolveEntryState(archived).visualState, "archived");
  assert.equal(resolveEntryState(deleted).visualState, "deleted");
  assert.equal(
    resolveEntryState(deleted, null, { compactDeleted: true }).label,
    "Deleted",
  );
  assert.equal(resolveEntryState(deleted).label, "Deleted · History retained");

  assert.equal(resolveRevisionVisualState("published"), "published");
  assert.equal(resolveRevisionVisualState("draft"), "saved-unpublished");
  assert.equal(resolveRevisionVisualState("unpublished"), "unpublished");
  assert.equal(resolveRevisionVisualState("archived"), "unpublished");
});
