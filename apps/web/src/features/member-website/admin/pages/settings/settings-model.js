export function editableEntry(entry) {
  return structuredClone(entry);
}

export const makeEditor = (entry) => ({
  entry: editableEntry(entry),
  baseline: editableEntry(entry),
  revisions: [],
  historyLoaded: false,
  historyLoading: false,
  historyError: "",
  busy: false,
  error: "",
  message: "",
});

export const recordView = (entry) =>
  entry.deleted_at ? "deleted" : entry.archived_at ? "archived" : "active";

export function sectionFields(payload = {}, sectionKey) {
  if (sectionKey === "event")
    return (
      payload.eventCta || {
        enabled: false,
        label: "Join The Event",
        url: "",
        dashboardUrl: "",
      }
    );
  if (sectionKey === "social")
    return { socialLinks: payload.socialLinks || [] };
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
