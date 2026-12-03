import { DEFAULT_EVENT_SLUG } from "@kcf/contracts";
import { api, API_BASE } from "../../../shared/api/client.js";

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

// Staff Event Operations API (requires KCF Google workspace session)
export async function fetchEventStaffMe() {
  return api("/events/me");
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
  return api("/auth/sign-out", {
    method: "POST",
    body: "{}",
  });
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

export async function deleteEventRegistration(id, slug = DEFAULT_EVENT_SLUG) {
  return api(
    `/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(id)}`,
    { method: "DELETE" },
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

// Step 3: Leads Nominations & Mass Invite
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

export function getEventWorkbookExportUrl(
  stage,
  filters = {},
  slug = DEFAULT_EVENT_SLUG,
) {
  return `${API_BASE}/api/v1/events/${encodeURIComponent(slug)}/export/${encodeURIComponent(stage)}.xlsx${buildQuery(filters)}`;
}
