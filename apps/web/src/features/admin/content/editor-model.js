import { editableEntry } from "./content-sections.js";
export const memberTemplate = {
  name: "",
  role: "",
  memberType: "member",
  cohort: "",
  graduationYear: null,
  biography: "",
  skills: [],
  teamSlugs: [],
  projectCredits: [],
  placements: [],
  photo: "",
  links: [],
  featured: false,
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
