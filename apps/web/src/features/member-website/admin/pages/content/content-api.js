import { api } from "../../../../../shared/api/client.js";

// Persist first, then return the authoritative saved state for this editor only.
export async function performContentAction(
  entry,
  operation,
  revisionId,
  entriesUrl,
) {
  let saved;
  if (operation === "save") {
    const body = {
      payload: entry.payload,
      order: entry.order,
      enabled: entry.enabled,
    };
    const result = await api(
      "/admin/content" + (entry.id ? "/" + entry.id : ""),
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
      `/admin/content/${entry.id}${operation === "delete" ? "" : "/" + operation}`,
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
        "Action completed, but the entry could not be refreshed. Reload saved entry before continuing.",
      );
    }
  }

  return saved;
}

export const loadEntries = (url) => api(url);
export const loadRevisions = (id) => api(`/admin/content/${id}/revisions`);
export const loadTemplates = () => api("/admin/templates");
export const inviteMember = (email, role) =>
  api("/admin/invites", {
    method: "POST",
    body: JSON.stringify({ email, role, rejectPending: true }),
  });
