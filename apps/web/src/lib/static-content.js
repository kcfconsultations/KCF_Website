import checkedIn from "../data/published-seed.json" with { type: "json" };

const staticTypes = new Set(["home", "pillar", "marquee-item"]);
const fixedSite = checkedIn.find((entry) => entry.type === "site-settings");

// Fixed content comes from source control, never a live or generated CMS snapshot.
// Preserve only the explicitly editable Social, Footer, and Event settings.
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
      footerTag: live.footerTag ?? base.footerTag,
      footerContacts: live.footerContacts ?? base.footerContacts,
    }),
    eventCta: {
      ...base.eventCta,
      enabled: live?.eventCta?.enabled === true,
      url: live?.eventCta?.url || "",
    },
  };
  return [
    ...entries.filter(
      (entry) => !staticTypes.has(entry.type) && entry.type !== "site-settings",
    ),
    ...checkedIn.filter((entry) => staticTypes.has(entry.type)),
    { ...fixedSite, ...liveSite, enabled: true, payload },
  ];
}
