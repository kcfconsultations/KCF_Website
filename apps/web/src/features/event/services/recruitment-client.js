import { DEFAULT_EVENT_SLUG } from "@kcf/contracts";
import { api, API_BASE } from "../../../shared/api/client.js";
import {
  cacheDashboardRows,
  clearCachedDashboardRows,
  isConnectionOrDbError,
  removeCachedDashboardRow,
  reportDashboardConnectionLost,
  reportDashboardConnectionRestored,
} from "../dashboard/dashboard-connection.js";

async function staffApi(path, options) {
  try {
    const res = await api(path, options);
    reportDashboardConnectionRestored();
    return res;
  } catch (err) {
    if (isConnectionOrDbError(err)) {
      reportDashboardConnectionLost(err);
    }
    throw err;
  }
}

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

// Public API (config only — no auth required)
export async function fetchEventConfig(slug = DEFAULT_EVENT_SLUG) {
  return api(`/public/events/${encodeURIComponent(slug)}/config`);
}

// Isolated Event Applicant Auth & Registration API (@kiit.ac.in Google OAuth)
export async function fetchApplicantEventState(slug = DEFAULT_EVENT_SLUG) {
  return api(`/event-applicant/${encodeURIComponent(slug)}/me`);
}

export async function startApplicantGoogleSignIn({
  roleId,
  turnstileToken,
} = {}) {
  return api("/event-auth/google/start", {
    method: "POST",
    headers: turnstileToken ? { "X-Turnstile-Token": turnstileToken } : {},
    body: JSON.stringify({ roleId: roleId || "" }),
  });
}

export async function signOutApplicant() {
  return api("/event-auth/sign-out", {
    method: "POST",
    body: "{}",
  });
}

export async function submitRecruitmentApplication(
  payload,
  slug = DEFAULT_EVENT_SLUG,
) {
  return api(`/event-applicant/${encodeURIComponent(slug)}/register`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function submitApplicantFeedback(
  payload,
  slug = DEFAULT_EVENT_SLUG,
) {
  return api(`/event-applicant/${encodeURIComponent(slug)}/feedback`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// Staff Event Operations API (requires KCF Google workspace session)
export async function fetchEventStaffMe() {
  return staffApi("/events/me");
}

export async function startStaffGoogleSignIn({
  callbackURL,
  turnstileToken,
} = {}) {
  return api("/auth/sign-in/social", {
    method: "POST",
    headers: turnstileToken ? { "X-Turnstile-Token": turnstileToken } : {},
    body: JSON.stringify({
      provider: "google",
      callbackURL,
    }),
  });
}

export async function signOutStaff() {
  clearCachedDashboardRows();
  return api("/auth/sign-out", {
    method: "POST",
    body: "{}",
  });
}

export async function fetchRegistrations(
  filters = {},
  slug = DEFAULT_EVENT_SLUG,
) {
  const res = await staffApi(
    `/events/${encodeURIComponent(slug)}/registrations${buildQuery(filters)}`,
  );
  if (Array.isArray(res?.items)) cacheDashboardRows(res.items);
  return res;
}

export async function fetchRegistrationDetail(id, slug = DEFAULT_EVENT_SLUG) {
  const res = await staffApi(
    `/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(id)}`,
  );
  if (res?.registration) cacheDashboardRows([res.registration]);
  return res;
}

export async function deleteEventRegistration(id, slug = DEFAULT_EVENT_SLUG) {
  const res = await staffApi(
    `/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  removeCachedDashboardRow(id);
  return res;
}

export async function lookupRegistrationByCode(
  code,
  slug = DEFAULT_EVENT_SLUG,
) {
  const res = await staffApi(
    `/events/${encodeURIComponent(slug)}/lookup${buildQuery({ code })}`,
  );
  if (res?.registration) cacheDashboardRows([res.registration]);
  return res;
}

export async function checkInRegistration(id, slug = DEFAULT_EVENT_SLUG) {
  const res = await staffApi(
    `/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(id)}/check-in`,
    { method: "POST" },
  );
  if (res?.id) cacheDashboardRows([res]);
  return res;
}

export async function createWalkInRegistration(
  payload,
  slug = DEFAULT_EVENT_SLUG,
) {
  const res = await staffApi(
    `/events/${encodeURIComponent(slug)}/registrations/walk-in`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  if (res?.id) cacheDashboardRows([res]);
  return res;
}

// Step 2: Proctor Terminal
export async function fetchProctorQueue(
  filters = {},
  slug = DEFAULT_EVENT_SLUG,
) {
  const res = await staffApi(
    `/events/${encodeURIComponent(slug)}/evaluations/queue${buildQuery(filters)}`,
  );
  if (Array.isArray(res?.items)) cacheDashboardRows(res.items);
  return res;
}

export async function submitProctorEvaluation(
  registrationId,
  payload,
  slug = DEFAULT_EVENT_SLUG,
) {
  return staffApi(
    `/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(registrationId)}/evaluations`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

// Step 3: Leads Nominations & Mass Invite
export async function fetchNominations(
  filters = {},
  slug = DEFAULT_EVENT_SLUG,
) {
  const res = await staffApi(
    `/events/${encodeURIComponent(slug)}/nominations${buildQuery(filters)}`,
  );
  if (Array.isArray(res?.items)) cacheDashboardRows(res.items);
  return res;
}

export async function toggleNomination(
  registrationId,
  nominated,
  slug = DEFAULT_EVENT_SLUG,
) {
  return staffApi(
    `/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(registrationId)}/nomination`,
    {
      method: "PATCH",
      body: JSON.stringify({ nominated }),
    },
  );
}

export async function sendMassNominationInvites(
  payload,
  slug = DEFAULT_EVENT_SLUG,
) {
  return staffApi(
    `/events/${encodeURIComponent(slug)}/nominations/mass-invite`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchEventFeedback(slug = DEFAULT_EVENT_SLUG) {
  return staffApi(`/events/${encodeURIComponent(slug)}/feedback`);
}

export function getEventCsvExportUrl(
  stage,
  filters = {},
  slug = DEFAULT_EVENT_SLUG,
) {
  return `${API_BASE}/api/v1/events/${encodeURIComponent(slug)}/export/${encodeURIComponent(stage)}.csv${buildQuery(filters)}`;
}

export function getEventWorkbookExportUrl(
  stage,
  filters = {},
  slug = DEFAULT_EVENT_SLUG,
) {
  return `${API_BASE}/api/v1/events/${encodeURIComponent(slug)}/export/${encodeURIComponent(stage)}.xlsx${buildQuery(filters)}`;
}
