import assert from "node:assert/strict";
import { test } from "node:test";
import seed from "../apps/api/src/db/seed-content.json" with { type: "json" };
import {
  editableCollections,
  sectionFields,
  mergeSection,
  contentSections,
  entryDirty,
  editableEntry,
  entryStatus,
  entryTitle,
} from "../apps/web/src/features/member-website/admin/pages/content/content-sections.js";
import { socialLinks } from "../apps/web/src/features/public-website/lib/social-links.js";
import { createStructuredData } from "../apps/web/src/features/public-website/lib/seo.js";
import { resolvePublicContent } from "../apps/web/src/features/public-website/content/static-content.js";
import staticSeed from "../apps/web/src/features/public-website/content/published-seed.json" with { type: "json" };

const settings = seed.find((entry) => entry.type === "site-settings").payload;

test("older API settings cannot crash route metadata after the content refresh", () => {
  const entries = structuredClone(staticSeed);
  const legacy = entries.find((entry) => entry.type === "site-settings").payload;
  delete legacy.socialLinks;
  delete legacy.footerContacts;
  delete legacy.footerTag;
  const resolved = resolvePublicContent(entries).find(
    (entry) => entry.type === "site-settings",
  ).payload;
  assert.deepEqual(resolved.socialLinks, settings.socialLinks);
  assert.deepEqual(resolved.footerContacts, settings.footerContacts);
  assert.equal(resolved.footerTag, settings.footerTag);
  const route = entries.find((entry) => entry.type === "page").payload;
  const organization = createStructuredData(route, resolved)["@graph"][0];
  assert.deepEqual(organization.sameAs, settings.socialLinks.map((link) => link.url));
  assert.deepEqual(createStructuredData(route, legacy)["@graph"][0].sameAs, []);
  legacy.socialLinks = [];
  assert.deepEqual(resolvePublicContent(entries).find(
    (entry) => entry.type === "site-settings",
  ).payload.socialLinks, []);
});

test("settings navigation defines four direct forms and five collapsed collections", () => {
  assert.deepEqual(
    contentSections.map((section) => section.label),
    [
      "Join the event",
      "Social links",
      "Footer",
      "Ticker settings",
      "Members",
      "Teams",
      "Case studies",
      "Simulator cases",
      "Radar hotspots",
    ],
  );
  assert.deepEqual(
    contentSections
      .filter((section) => section.direct)
      .map((section) => section.key),
    ["event", "social", "footer", "ticker"],
  );
  assert.equal(new Set(contentSections.map((section) => section.key)).size, 9);
});

test("editor baselines are independent and track new, changed and restored entries", () => {
  const source = {
    ...seed.find((entry) => entry.type === "case-study"),
    id: "fixture",
    status: "published",
  };
  const editor = {
    entry: editableEntry(source),
    baseline: editableEntry(source),
  };
  assert.equal(entryDirty(editor), false);
  editor.entry.payload.title = "Local change";
  assert.equal(entryDirty(editor), true);
  assert.notEqual(source.payload.title, "Local change");
  assert.equal(entryTitle(editor.entry), "Local change");
  editor.entry = editableEntry(editor.baseline);
  assert.equal(entryDirty(editor), false);
  editor.entry.order += 1;
  assert.equal(entryDirty(editor), true);
  assert.equal(entryStatus(source), "Published");
  assert.equal(entryStatus({ ...source, status: "draft" }), "Saved draft");
  assert.equal(
    entryDirty({ ...editor, entry: { ...source, id: undefined } }),
    true,
  );
});

test("Content omits page editors and exposes each shared setting only once", () => {
  for (const type of [
    "page",
    "connect-page",
    "member-page",
    "case-page",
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
  assert.deepEqual(sectionFields(settings, "event"), {
    eventCta: {
      enabled: settings.eventCta.enabled,
      url: settings.eventCta.url,
    },
  });
  assert.deepEqual(sectionFields(settings, "social"), {
    socialLinks: settings.socialLinks,
  });
  assert.deepEqual(sectionFields(settings, "footer"), {
    footerTag: settings.footerTag,
    footerContacts: settings.footerContacts,
  });
});

test("section edits preserve every unrelated field and share social names and URLs", () => {
  for (const section of ["collections", "social", "footer", "event"])
    assert.deepEqual(
      mergeSection(settings, sectionFields(settings, section)),
      settings,
    );
  const links = [
    { name: "Our LinkedIn", url: "https://example.com/linkedin" },
    { name: "YouTube", url: "https://example.com/youtube" },
  ];
  const updated = mergeSection(settings, { socialLinks: links });
  assert.deepEqual(updated, {
    ...settings,
    socialLinks: links,
  });
  assert.deepEqual(socialLinks(updated), links);
  const footer = sectionFields(settings, "footer");
  footer.footerTag = "A new bottom quote";
  footer.footerContacts = [
    { label: "Email", text: "kcf@example.com", url: "" },
    { label: "Contact", text: "Direct contact", url: "/connect" },
  ];
  assert.deepEqual(mergeSection(settings, footer), {
    ...settings,
    footerTag: "A new bottom quote",
    footerContacts: footer.footerContacts,
  });
});

test("fixed content ignores CMS edits while social, footer and event values stay mutable", () => {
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
  site.footerTag = "Editable footer";
  site.footerContacts = [
    { label: "Email", text: "kcf@example.com", url: "" },
  ];
  site.socialLinks = [
    { name: "Community", url: "https://example.com/social" },
  ];
  site.eventCta = {
    label: "Unexpected label override",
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
  assert.equal(result.eventCta.label, fixed.eventCta.label);
  assert.equal(result.eventCta.enabled, false);
  assert.equal(result.eventCta.url, "https://example.com/event");
  assert.equal(result.footerTag, "Editable footer");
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
