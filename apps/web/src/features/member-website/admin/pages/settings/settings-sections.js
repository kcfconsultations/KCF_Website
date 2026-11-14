export const settingsSections = [
  {
    key: "event",
    label: "Join the event",
    type: "site-settings",
    direct: true,
  },
  { key: "social", label: "Social links", type: "site-settings", direct: true },
  { key: "footer", label: "Footer", type: "site-settings", direct: true },
  {
    key: "ticker",
    label: "Ticker settings",
    type: "ticker-config",
    direct: true,
  },
  {
    key: "radar",
    label: "Radar hotspots",
    type: "radar-hotspot",
    singular: "radar hotspot",
  },
];

export function entryTitle(entry) {
  return (
    entry.payload?.label ||
    entry.payload?.tag ||
    entry.payload?.name ||
    entry.payload?.title ||
    entry.slug ||
    "Untitled"
  );
}

export function entryStatus(entry) {
  if (entry.deleted_at) return "Deleted";
  if (entry.archived_at) return "Archived";
  return (
    {
      published: "Published",
      draft: "Saved draft",
      unpublished: "Unpublished",
      archived: "Unpublished",
    }[entry.status] || "Saved draft"
  );
}
