export const editableCollections = [
  "member",
  "team",
  "case-study",
  "simulator-case",
];

export const contentSections = [
  { key: "members", label: "Members", type: "member", singular: "member" },
  { key: "teams", label: "Teams", type: "team", singular: "team" },
  {
    key: "cases",
    label: "Case studies",
    type: "case-study",
    singular: "case study",
  },
  {
    key: "simulators",
    label: "Simulator cases",
    type: "simulator-case",
    singular: "simulator case",
  },
];

export function editableEntry(entry) {
  const copy = structuredClone(entry);
  if (copy.type === "case-study") copy.payload = { cover: "", ...copy.payload };
  return copy;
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
    entry?.payload?.name ||
    entry?.payload?.title ||
    entry?.payload?.label ||
    entry?.payload?.client ||
    entry?.slug ||
    "New entry"
  );
}

export function entryStatus(entry) {
  if (!entry.id) return "Not saved";
  if (entry.deleted_at) return "Deleted · History retained";
  if (entry.archived_at) return "Archived";
  return (
    {
      draft: "Saved draft",
      published: "Published",
      archived: "Unpublished",
      unpublished: "Unpublished",
    }[entry.status] || "Saved"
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
