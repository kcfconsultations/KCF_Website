export const memberTemplate = {
  name: "",
  role: "",
  memberType: "",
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
