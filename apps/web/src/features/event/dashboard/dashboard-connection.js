const CACHE_STORAGE_KEY = "kcf_event_dashboard_cache_v1";

let connectionState = {
  offline: false,
  reason: "",
  since: null,
};

const listeners = new Set();
let cachedRowsById = new Map();
let cacheUpdatedAt = null;
let cacheHydrated = false;

function notify() {
  const snapshot = { ...connectionState };
  for (const listener of listeners) {
    listener(snapshot);
  }
}

function hydrateCache() {
  if (cacheHydrated || typeof window === "undefined") return;
  cacheHydrated = true;
  try {
    const raw = window.sessionStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.rows)) {
      cachedRowsById = new Map(
        parsed.rows
          .filter((r) => r && typeof r.id === "string")
          .map((r) => [r.id, r]),
      );
      cacheUpdatedAt = parsed.updatedAt || null;
    }
  } catch {
    // Ignore storage quota or malformed cache errors
  }
}

function persistCache() {
  if (typeof window === "undefined") return;
  try {
    const rows = Array.from(cachedRowsById.values());
    window.sessionStorage.setItem(
      CACHE_STORAGE_KEY,
      JSON.stringify({ rows, updatedAt: cacheUpdatedAt }),
    );
  } catch {
    // Ignore sessionStorage write failures (private browsing / quota)
  }
}

export function isConnectionOrDbError(err) {
  if (!err) return false;
  if (typeof err.status === "number") {
    return err.status >= 500;
  }
  // Network error, CORS/gateway drop, or AbortSignal.timeout
  return true;
}

export function reportDashboardConnectionLost(err) {
  const reason =
    typeof err === "string"
      ? err
      : err?.message || "Database connection unavailable";
  if (connectionState.offline && connectionState.reason === reason) return;
  connectionState = {
    offline: true,
    reason,
    since: connectionState.since || new Date().toISOString(),
  };
  notify();
}

export function reportDashboardConnectionRestored() {
  if (!connectionState.offline) return;
  connectionState = {
    offline: false,
    reason: "",
    since: null,
  };
  notify();
}

export function getDashboardConnectionState() {
  return { ...connectionState };
}

export function subscribeDashboardConnection(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function cacheDashboardRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return;
  hydrateCache();
  let changed = false;
  for (const row of rows) {
    if (!row || typeof row.id !== "string") continue;
    const prev = cachedRowsById.get(row.id);
    cachedRowsById.set(row.id, prev ? { ...prev, ...row } : row);
    changed = true;
  }
  if (changed) {
    cacheUpdatedAt = new Date().toISOString();
    persistCache();
  }
}

export function removeCachedDashboardRow(id) {
  if (!id) return;
  hydrateCache();
  if (cachedRowsById.delete(id)) {
    cacheUpdatedAt = new Date().toISOString();
    persistCache();
  }
}

export function clearCachedDashboardRows() {
  cachedRowsById = new Map();
  cacheUpdatedAt = null;
  cacheHydrated = true;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(CACHE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

export function getCachedDashboardSnapshot() {
  hydrateCache();
  return {
    rows: Array.from(cachedRowsById.values()),
    updatedAt: cacheUpdatedAt,
  };
}

function escapeCsvCell(value) {
  let str = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCachedSnapshotCsv(rows) {
  const headers = [
    "Name",
    "Roll No.",
    "Email",
    "Domain",
    "Year",
    "Status",
    "Short Code",
    "Source",
    "Evaluations",
    "Average Marks",
    "Max Marks",
  ];
  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.fullName ?? "",
        r.rollNo ?? "",
        r.email ?? "",
        r.domain ?? "",
        r.yearOfStudy ?? "",
        r.status ?? "",
        r.shortCode ?? "",
        r.source ?? "",
        r.evaluationCount ?? "",
        r.averageMarks ?? "",
        r.averageMaxMarks ?? "",
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  return lines.join("\r\n");
}

export function downloadCachedSnapshotCsv() {
  const { rows } = getCachedDashboardSnapshot();
  if (rows.length === 0 || typeof window === "undefined") return false;
  const csv = buildCachedSnapshotCsv(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = window.URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const link = document.createElement("a");
  link.href = url;
  link.download = `kcf-event-cache-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
  return true;
}
