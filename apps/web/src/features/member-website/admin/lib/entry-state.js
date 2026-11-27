import { entryDirty } from "./editor-state.js";

/**
 * Derive the underlying persisted entry state without any backend changes.
 * @param {Record<string, any> | null | undefined} entry
 */
export function resolveEntryBaseState(entry) {
  if (!entry?.id) return "unsaved";
  if (entry.deleted_at) return "deleted";
  if (entry.archived_at) return "archived";
  if (entry.status === "published") return "published";
  if (entry.status === "draft") return "saved-unpublished";
  if (entry.status === "unpublished" || entry.status === "archived") {
    return "unpublished";
  }
  return "saved-unpublished";
}

/**
 * Format the human-readable status label for an entry's persisted state.
 * @param {Record<string, any> | null | undefined} entry
 * @param {{ compactDeleted?: boolean }} [options]
 */
export function entryStatus(entry, { compactDeleted = false } = {}) {
  const base = resolveEntryBaseState(entry);
  if (base === "unsaved") return "Not saved";
  if (base === "deleted") {
    return compactDeleted ? "Deleted" : "Deleted · History retained";
  }
  if (base === "archived") return "Archived";
  if (base === "published") return "Published";
  if (base === "saved-unpublished") return "Saved draft (unpublished)";
  return "Unpublished";
}

/**
 * Resolve both semantic and visual state (including local unsaved edits)
 * so every admin view displays consistent labels and palette colors.
 * @param {Record<string, any> | null | undefined} entry
 * @param {{ entry?: any; baseline?: any } | null | undefined} [editor]
 * @param {{ compactDeleted?: boolean }} [options]
 */
export function resolveEntryState(entry, editor, options = {}) {
  const baseState = resolveEntryBaseState(entry);
  const dirty = Boolean(editor && entryDirty(editor));
  const inactive = baseState === "archived" || baseState === "deleted";
  const visualState =
    baseState === "unsaved" || (dirty && !inactive) ? "unsaved" : baseState;
  const baseLabel = entryStatus(entry, options);
  const label =
    dirty && entry?.id ? `${baseLabel} · Unsaved changes` : baseLabel;

  return {
    baseState,
    visualState,
    dirty,
    isPublishedNormal: visualState === "published",
    baseLabel,
    label,
  };
}

/**
 * Map a historical revision's status to a visual state key for styling.
 * @param {string | null | undefined} status
 */
export function resolveRevisionVisualState(status) {
  if (status === "published") return "published";
  if (status === "draft") return "saved-unpublished";
  if (status === "unpublished" || status === "archived") return "unpublished";
  return "saved-unpublished";
}
