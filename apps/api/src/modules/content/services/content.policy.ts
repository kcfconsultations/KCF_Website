import { conflict, notFound } from "../../../shared/errors.js";
import type { Actor } from "../../auth/auth.types.js";
import { requireOwner } from "../../auth/authorization.js";
import type { ContentEntryRecord } from "../repositories/content.repository.js";

export function checkWritable(
  entry: ContentEntryRecord | undefined,
  label = "Content",
): asserts entry is ContentEntryRecord {
  if (!entry || entry.deleted_at) {
    throw notFound(`${label} not found`);
  }
  if (entry.archived_at) {
    throw conflict(
      "Restore this entry from the archive before editing or publishing",
    );
  }
}

export function checkEdit(actor: Actor, type: string) {
  if (type === "site-settings") requireOwner(actor);
}
