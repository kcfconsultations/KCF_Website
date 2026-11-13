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

export const sectionDescriptions = {
  event: "Global CTA button and registration link.",
  social:
    "Maintain official corporate and social channels rendered in the global navbar and footer.",
  footer:
    "Manage public point of contact links and inquiry channels displayed across the global website footer.",
  ticker:
    "Live stock ticker banner parameters, market hours disclosure, and monitored Indian and US equities.",
  radar:
    "Interactive 3D globe operational nodes highlighting worldwide capabilities and proven metrics.",
};

export function sectionFields(payload = {}, sectionKey) {
  if (sectionKey === "event")
    return (
      payload.eventCta || {
        enabled: false,
        label: "Join The Event",
        url: "",
      }
    );
  if (sectionKey === "social") return { socialLinks: payload.socialLinks || [] };
  if (sectionKey === "footer")
    return {
      footerContacts: payload.footerContacts || [],
    };
  if (sectionKey === "ticker") return payload;
  return {};
}

export function mergeSection(payload = {}, sectionPayload = {}, sectionKey) {
  if (sectionKey === "event") {
    return { ...payload, eventCta: sectionPayload };
  }
  if (sectionKey === "social") {
    return { ...payload, socialLinks: sectionPayload.socialLinks || [] };
  }
  if (sectionKey === "footer") {
    return {
      ...payload,
      footerContacts: sectionPayload.footerContacts || [],
    };
  }
  if (sectionKey === "ticker") {
    return { ...payload, ...sectionPayload };
  }
  return payload;
}

export function editableEntry(entry) {
  return structuredClone(entry);
}

export function entryDirty(editor) {
  if (!editor?.entry || !editor?.baseline) return false;
  return (
    !editor.entry.id ||
    JSON.stringify({
      payload: editor.entry.payload,
      order: editor.entry.order,
      enabled: editor.entry.enabled,
    }) !==
      JSON.stringify({
        payload: editor.baseline.payload,
        order: editor.baseline.order,
        enabled: editor.baseline.enabled,
      })
  );
}

export function entryChanged(editor) {
  if (!editor?.entry || !editor?.baseline) return false;
  return (
    JSON.stringify({
      payload: editor.entry.payload,
      order: editor.entry.order,
      slug: editor.entry.slug,
      enabled: editor.entry.enabled,
    }) !==
    JSON.stringify({
      payload: editor.baseline.payload,
      order: editor.baseline.order,
      slug: editor.baseline.slug,
      enabled: editor.baseline.enabled,
    })
  );
}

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

export function revisionPerson(email, id) {
  if (email) return email;
  if (id === "seed") return "System (initial content)";
  if (id === "demo-seed") return "System (demo content)";
  return "Unknown (not recorded)";
}

export function revisionAction(action) {
  return (
    {
      "save-draft": "Draft saved",
      publish: "Published",
      rollback: "Restored and published",
      unpublish: "Unpublished",
      "legacy-publication": "Published (legacy record)",
    }[action] || "Legacy revision"
  );
}
