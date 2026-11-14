import { api } from "../../../../shared/api/client.js";

/** Ready and pending assets available to CMS content editors. */
export function listMedia() {
  return api("/admin/media");
}
