import { entryStatus as resolveSharedEntryStatus } from "../../lib/entry-state.js";

export const editableCollections = ["member", "team"];

export const contentSections = [
  { key: "members", label: "Members", type: "member", singular: "member" },
  { key: "teams", label: "Teams", type: "team", singular: "team" },
];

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
  return resolveSharedEntryStatus(entry);
}
