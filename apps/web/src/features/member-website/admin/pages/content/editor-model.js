import { editableEntry } from "./content-sections.js";
export const memberTemplate = {
  name: "",
  role: "",
  memberType: "executive",
  joiningYear: new Date().getFullYear(),
  leavingYear: null,
  kiitEmail: "",
  biography: "",
  skills: [],
  teamSlugs: [],
  projectCredits: [],
  placements: [],
  photo: "",
  links: [],
  needsReview: false,
};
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

export function computeMemberSlug(
  name = "",
  year = 2024,
  existingSlugs = new Set(),
  currentSlug = "",
) {
  const base = String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!base) return "";
  const joining = year || new Date().getFullYear();
  const candidate = `${base}-${joining}`;
  if (!existingSlugs.has(candidate) || currentSlug === candidate) {
    return candidate;
  }
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `${candidate}-${timestamp}`;
}
