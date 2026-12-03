import {
  EVENT_DOMAINS,
  EVENT_REGISTRATION_STATUSES,
  EVENT_YEARS_OF_STUDY,
} from "@kcf/contracts";

export const DOMAIN_FILTER_OPTIONS = [
  { value: "", label: "All domains" },
  ...EVENT_DOMAINS.map((d) => ({ value: d, label: d })),
];

export const YEAR_FILTER_OPTIONS = [
  { value: "", label: "All years" },
  ...EVENT_YEARS_OF_STUDY.map((y) => ({ value: y, label: y })),
];

export const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All statuses" },
  ...EVENT_REGISTRATION_STATUSES.map((s) => ({
    value: s,
    label: s
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" "),
  })),
];

export const NOMINATION_STATUS_FILTER_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "evaluated", label: "Evaluated" },
  { value: "nominated", label: "Nominated" },
  { value: "invited", label: "Invited" },
];

export const DASHBOARD_SEARCH_PLACEHOLDER = "Search name, roll no., email...";

/**
 * Case-insensitive substring filter across student registration rows.
 * Preserves whatever server-side domain/year/status filters were already applied.
 */
export function filterRegistrationsByQuery(items, query) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const normalized = String(query || "").trim().toLowerCase();
  if (!normalized) return items;

  return items.filter((item) => {
    const haystack = [
      item?.fullName,
      item?.rollNo,
      item?.email,
      item?.shortCode,
      item?.domain,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalized);
  });
}
