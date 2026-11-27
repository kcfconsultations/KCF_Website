export const collections = [
  ["member", "Members", "members"],
  ["team", "Teams", "teams"],
  ["case-study", "Case studies", "cases"],
  ["simulator-case", "Simulator cases", "simulators"],
  ["radar-hotspot", "Radar hotspots", "radar"],
  ["site-settings", "Site settings", "event"],
  ["ticker-config", "Ticker settings", "ticker"],
];
export const info = (type) => collections.find(([key]) => key === type);
export const isSettingType = (type) =>
  ["site-settings", "ticker-config", "radar-hotspot"].includes(type);
export const contentUrl = (type, id) => {
  const section = info(type)?.[2] || (isSettingType(type) ? "event" : "members");
  const basePath = isSettingType(type) ? "/admin/settings" : "/admin/content";
  return `${basePath}?section=${section}${id ? `&entry=${encodeURIComponent(id)}` : ""}`;
};
export const date = (value) =>
  new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
