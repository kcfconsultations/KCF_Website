import { DEFAULT_EVENT_SLUG } from "@kcf/contracts";
import { api, API_BASE } from "../../../shared/api/client.js";

const RECEIPT_STORAGE_KEY = "kcf_event_recruitment_receipt_v2";

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      sp.set(k, String(v));
    }
  }
  const str = sp.toString();
  return str ? `?${str}` : "";
}

export function getSavedReceipt() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(RECEIPT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveReceipt(receipt) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(receipt));
  } catch {
    // Non-fatal in private browsing
  }
}

export function clearSavedReceipt() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(RECEIPT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

// Public API
export async function fetchEventConfig(slug = DEFAULT_EVENT_SLUG) {
  return api(`/public/events/${encodeURIComponent(slug)}/config`);
}

export async function submitRecruitmentApplication(
  payload,
  slug = DEFAULT_EVENT_SLUG,
) {
  const result = await api(`/public/events/${encodeURIComponent(slug)}/register`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  saveReceipt(result);
  return result;
}

// Staff Event Operations API (requires KCF Google workspace session)
export async function fetchEventStaffMe() {
  return api("/events/me");
}

export async function fetchRegistrations(
  filters = {},
  slug = DEFAULT_EVENT_SLUG,
) {
  return api(
    `/events/${encodeURIComponent(slug)}/registrations${buildQuery(filters)}`,
  );
}

export async function fetchRegistrationDetail(id, slug = DEFAULT_EVENT_SLUG) {
  return api(
    `/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(id)}`,
  );
}

export async function lookupRegistrationByCode(
  code,
  slug = DEFAULT_EVENT_SLUG,
) {
  return api(
    `/events/${encodeURIComponent(slug)}/lookup${buildQuery({ code })}`,
  );
}

export async function checkInRegistration(id, slug = DEFAULT_EVENT_SLUG) {
  return api(
    `/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(id)}/check-in`,
    { method: "POST" },
  );
}

export async function createWalkInRegistration(
  payload,
  slug = DEFAULT_EVENT_SLUG,
) {
  return api(
    `/events/${encodeURIComponent(slug)}/registrations/walk-in`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

// Step 2: Proctor Terminal
export async function fetchProctorQueue(
  filters = {},
  slug = DEFAULT_EVENT_SLUG,
) {
  return api(
    `/events/${encodeURIComponent(slug)}/evaluations/queue${buildQuery(filters)}`,
  );
}

export async function submitProctorEvaluation(
  registrationId,
  payload,
  slug = DEFAULT_EVENT_SLUG,
) {
  return api(
    `/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(registrationId)}/evaluations`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

// Step 3: Leads Nominations, CSV Import & Mass Invite
export async function fetchNominations(
  filters = {},
  slug = DEFAULT_EVENT_SLUG,
) {
  return api(
    `/events/${encodeURIComponent(slug)}/nominations${buildQuery(filters)}`,
  );
}

export async function toggleNomination(
  registrationId,
  nominated,
  slug = DEFAULT_EVENT_SLUG,
) {
  return api(
    `/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(registrationId)}/nomination`,
    {
      method: "PATCH",
      body: JSON.stringify({ nominated }),
    },
  );
}

export async function importNominationsCsv(
  payload,
  slug = DEFAULT_EVENT_SLUG,
) {
  return api(
    `/events/${encodeURIComponent(slug)}/nominations/import-csv`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export async function sendMassNominationInvites(
  payload,
  slug = DEFAULT_EVENT_SLUG,
) {
  return api(
    `/events/${encodeURIComponent(slug)}/nominations/mass-invite`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function getEventCsvExportUrl(
  stage,
  filters = {},
  slug = DEFAULT_EVENT_SLUG,
) {
  return `${API_BASE}/api/v1/events/${encodeURIComponent(slug)}/export/${encodeURIComponent(stage)}.csv${buildQuery(filters)}`;
}
