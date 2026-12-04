import checkedIn from "./published-seed.json" with { type: "json" };

const staticTypes = new Set(["home", "pillar", "marquee-item"]);
const allowedDynamicTypes = new Set([
  "page",
  "radar-hotspot",
  "member-page",
  "member",
  "team",
  "connect-page",
  "ticker-config",
  "media",
]);
const allowedPageSlugs = new Set(["home", "members", "connect"]);
const fixedSite = checkedIn.find((entry) => entry.type === "site-settings");

// Fixed content comes from source control, never a live or generated CMS snapshot.
// Preserve only the explicitly editable Social, Footer contacts, and Event settings.
export function resolvePublicContent(entries) {
  const liveSite = entries.find(
    (entry) => entry.type === "site-settings" && entry.enabled !== false,
  );
  const live = liveSite?.payload;
  const base = fixedSite.payload;
  const payload = {
    ...base,
    ...(live && {
      socialLinks: Array.isArray(live.socialLinks)
        ? live.socialLinks
        : base.socialLinks,
      footerContacts: live.footerContacts ?? base.footerContacts,
    }),
    eventCta: {
      ...base.eventCta,
      label: live?.eventCta?.label?.trim() || base.eventCta.label,
      enabled: live?.eventCta?.enabled === true,
      url: live?.eventCta?.url || "",
    },
  };
  return [
    ...entries.filter(
      (entry) =>
        allowedDynamicTypes.has(entry.type) &&
        (entry.type !== "page" || allowedPageSlugs.has(entry.slug)),
    ),
    ...checkedIn.filter((entry) => staticTypes.has(entry.type)),
    { ...fixedSite, ...liveSite, enabled: true, payload },
  ];
}
