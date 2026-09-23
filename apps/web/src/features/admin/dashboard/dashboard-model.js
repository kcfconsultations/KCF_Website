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
export const contentUrl = (type, id) =>
  `/admin/content?section=${info(type)?.[2] || "event"}${id ? `&entry=${encodeURIComponent(id)}` : ""}`;
export const date = (value) =>
  new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
