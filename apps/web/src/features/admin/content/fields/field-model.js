export function blank(value) {
  if (Array.isArray(value)) return [];
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, blank(v)]),
    );
  return typeof value === "boolean"
    ? false
    : typeof value === "number"
      ? 0
      : "";
}
export const choices = {
  memberType: ["leadership", "member", "alumni", "mentor"],
  icon: ["BookOpen", "Trophy", "Briefcase", "Lightbulb"],
  schemaType: ["WebPage", "CollectionPage", "ContactPage"],
};
