import { api } from "../../../../../shared/api/client.js";

export async function performSettingsAction(
  entry,
  operation,
  revisionId,
  entriesUrl = "/admin/settings",
) {
  let saved;
  if (operation === "save") {
    const body = {
      payload: entry.payload,
      order: entry.order ?? 0,
      enabled: entry.enabled ?? true,
    };
    const result = await api(
      "/admin/settings" + (entry.id ? "/" + entry.id : ""),
      {
        method: entry.id ? "PUT" : "POST",
        body: JSON.stringify(
          entry.id
            ? { ...body, expectedVersion: entry.version }
            : { ...body, type: entry.type, slug: entry.slug },
        ),
      },
    );
    saved = {
      ...entry,
      id: result.id,
      version: result.version,
      status: "draft",
      payload: result.revision.payload,
    };
  } else {
    const res = await api(
      `/admin/settings/${entry.id}${operation === "delete" ? "" : "/" + operation}`,
      {
        method: operation === "delete" ? "DELETE" : "POST",
        body: JSON.stringify({
          expectedVersion: entry.version,
          ...(revisionId ? { revisionId } : {}),
        }),
      },
    );
    if (res?.permanentlyDeleted) {
      return { id: entry.id, permanentlyDeleted: true };
    }
    if (res?.entry) {
      return res.entry;
    }
    const entries = await api(entriesUrl);
    saved = entries.find((row) => row.id === entry.id);
    if (!saved) {
      if (operation === "delete" && entry.deleted_at) {
        return { id: entry.id, permanentlyDeleted: true };
      }
      throw new Error(
        "Action completed, but the setting could not be refreshed. Reload saved entry before continuing.",
      );
    }
  }

  return saved;
}

export const loadEntries = (url) => api(url);
export const loadRevisions = (id) => api(`/admin/settings/${id}/revisions`);
