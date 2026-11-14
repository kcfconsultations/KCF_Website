export function editableEntry(entry) {
  const copy = structuredClone(entry);
  if (copy.type === "case-study") copy.payload = { cover: "", ...copy.payload };
  return copy;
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
