import { EVENT_DOMAIN_IDS, isKiitEmail, KIIT_EMAIL_DOMAIN } from "@kcf/contracts";
import { config } from "../../config/env.js";
import { forbidden, unauthorized, unprocessable } from "../../shared/errors.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";

export const EVENT_SESSION_COOKIE = "kcf_event_applicant_session";
export const EVENT_OAUTH_STATE_COOKIE = "kcf_event_oauth_state";
const OAUTH_STATE_TTL_SECONDS = 60 * 10; // 10 minutes
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AuthenticatedApplicant {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

interface SignedOAuthState {
  state: string;
  codeVerifier: string;
  returnOrigin: string;
  roleId: string;
  exp: number;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array<ArrayBuffer> | null {
  try {
    const padded =
      input.replace(/-/g, "+").replace(/_/g, "/") +
      "=".repeat((4 - (input.length % 4)) % 4);
    const binary = atob(padded);
    const out = new Uint8Array(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

function randomToken(bytesLength = 32): string {
  const bytes = new Uint8Array(bytesLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return toBase64Url(new Uint8Array(digest));
}

async function getHmacKey() {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(config.BETTER_AUTH_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function signStatePayload(payload: SignedOAuthState): Promise<string> {
  const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getHmacKey();
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(encoded));
  return `${encoded}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifyStatePayload(
  rawCookie: string | undefined,
): Promise<SignedOAuthState | null> {
  if (!rawCookie) return null;
  const parts = rawCookie.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sigB64] = parts;
  const sigBytes = fromBase64Url(sigB64);
  if (!sigBytes) return null;

  const key = await getHmacKey();
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes,
    encoder.encode(encoded),
  );
  if (!valid) return null;

  const decodedBytes = fromBase64Url(encoded);
  if (!decodedBytes) return null;
  try {
    const parsed = JSON.parse(decoder.decode(decodedBytes)) as SignedOAuthState;
    if (
      typeof parsed.state !== "string" ||
      typeof parsed.codeVerifier !== "string" ||
      typeof parsed.returnOrigin !== "string" ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookie(
  cookieHeader: string | null | undefined,
  name: string,
): string | undefined {
  if (!cookieHeader) return undefined;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return undefined;
}

export function serializeCookie(
  name: string,
  value: string,
  options: {
    maxAge: number;
    path?: string;
    httpOnly?: boolean;
    sameSite?: "Lax" | "Strict" | "None";
    secure?: boolean;
  },
): string {
  const segments = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${options.path ?? "/"}`,
    `Max-Age=${options.maxAge}`,
    `SameSite=${options.sameSite ?? "Lax"}`,
  ];
  if (options.httpOnly !== false) segments.push("HttpOnly");
  if (options.secure ?? config.NODE_ENV === "production") {
    segments.push("Secure");
  }
  return segments.join("; ");
}

function resolveDefaultFrontendOrigin(): string {
  try {
    return new URL(config.ADMIN_APP_URL).origin;
  } catch {
    return config.origins[0] || "http://localhost:5173";
  }
}

function resolveSafeReturnOrigin(originHeader?: string | null): string {
  if (originHeader && config.origins.includes(originHeader)) {
    return originHeader;
  }
  return resolveDefaultFrontendOrigin();
}

function sanitizeRoleId(raw?: string): string {
  const cleaned = (raw || "").trim().toLowerCase();
  return (EVENT_DOMAIN_IDS as readonly string[]).includes(cleaned)
    ? cleaned
    : "";
}

function getCallbackUrl(): string {
  return `${config.BETTER_AUTH_URL.replace(/\/+$/, "")}/api/v1/event-auth/callback/google`;
}

export async function startEventGoogleOAuth(options: {
  originHeader?: string | null;
  roleId?: string;
}) {
  if (!config.GOOGLE_CLIENT_ID || !config.GOOGLE_CLIENT_SECRET) {
    throw unprocessable("Google sign-in is not configured on this server");
  }

  const state = randomToken(24);
  const codeVerifier = randomToken(32);
  const codeChallenge = await sha256Base64Url(codeVerifier);
  const returnOrigin = resolveSafeReturnOrigin(options.originHeader);
  const roleId = sanitizeRoleId(options.roleId);

  const signedState = await signStatePayload({
    state,
    codeVerifier,
    returnOrigin,
    roleId,
    exp: Date.now() + OAUTH_STATE_TTL_SECONDS * 1000,
  });

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", config.GOOGLE_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", getCallbackUrl());
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("hd", KIIT_EMAIL_DOMAIN);
  authUrl.searchParams.set("prompt", "select_account");

  const stateCookie = serializeCookie(EVENT_OAUTH_STATE_COOKIE, signedState, {
    maxAge: OAUTH_STATE_TTL_SECONDS,
    path: "/api/v1/event-auth",
  });

  return { url: authUrl.href, stateCookie };
}

function buildEventRedirect(
  origin: string,
  params: { roleId?: string; authError?: string },
): string {
  const isEventSubdomain = (() => {
    try {
      return new URL(origin).hostname.toLowerCase().startsWith("recruitment.");
    } catch {
      return false;
    }
  })();
  const url = new URL(isEventSubdomain ? "/" : "/event", origin);
  url.searchParams.set("apply", "1");
  if (params.roleId) url.searchParams.set("role", params.roleId);
  if (params.authError) url.searchParams.set("authError", params.authError);
  return url.href;
}

export async function completeEventGoogleOAuth(
  store: StoreInput,
  input: {
    code?: string;
    state?: string;
    oauthError?: string;
    cookieHeader?: string | null;
  },
): Promise<{ redirectUrl: string; cookies: string[] }> {
  const clearStateCookie = serializeCookie(EVENT_OAUTH_STATE_COOKIE, "", {
    maxAge: 0,
    path: "/api/v1/event-auth",
  });

  const rawStateCookie = parseCookie(
    input.cookieHeader,
    EVENT_OAUTH_STATE_COOKIE,
  );
  const parsedState = await verifyStatePayload(rawStateCookie);
  const returnOrigin = parsedState?.returnOrigin || resolveDefaultFrontendOrigin();
  const roleId = parsedState?.roleId || "";

  if (input.oauthError) {
    return {
      redirectUrl: buildEventRedirect(returnOrigin, {
        roleId,
        authError:
          input.oauthError === "access_denied" ? "cancelled" : "oauth_failed",
      }),
      cookies: [clearStateCookie],
    };
  }

  if (
    !parsedState ||
    !input.code ||
    !input.state ||
    parsedState.state !== input.state
  ) {
    return {
      redirectUrl: buildEventRedirect(returnOrigin, {
        roleId,
        authError: "oauth_failed",
      }),
      cookies: [clearStateCookie],
    };
  }

  // Exchange authorization code for access token
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: input.code,
      client_id: config.GOOGLE_CLIENT_ID,
      client_secret: config.GOOGLE_CLIENT_SECRET,
      redirect_uri: getCallbackUrl(),
      grant_type: "authorization_code",
      code_verifier: parsedState.codeVerifier,
    }),
  });

  if (!tokenRes.ok) {
    return {
      redirectUrl: buildEventRedirect(returnOrigin, {
        roleId,
        authError: "oauth_failed",
      }),
      cookies: [clearStateCookie],
    };
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return {
      redirectUrl: buildEventRedirect(returnOrigin, {
        roleId,
        authError: "oauth_failed",
      }),
      cookies: [clearStateCookie],
    };
  }

  const userInfoRes = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    },
  );
  if (!userInfoRes.ok) {
    return {
      redirectUrl: buildEventRedirect(returnOrigin, {
        roleId,
        authError: "oauth_failed",
      }),
      cookies: [clearStateCookie],
    };
  }

  const profile = (await userInfoRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };

  if (
    !profile.sub ||
    !profile.email ||
    profile.email_verified !== true ||
    !isKiitEmail(profile.email)
  ) {
    return {
      redirectUrl: buildEventRedirect(returnOrigin, {
        roleId,
        authError: "kiit_only",
      }),
      cookies: [clearStateCookie],
    };
  }

  const uow = resolveUnitOfWork(store);
  const rawSessionToken = randomToken(32);
  const tokenHash = await sha256Hex(rawSessionToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await uow.transaction(async (tx) => {
    const applicant = await tx.eventAuth.upsertApplicant({
      googleSub: profile.sub!,
      email: profile.email!.trim().toLowerCase(),
      name: (profile.name || profile.email!.split("@")[0] || "KIIT Student").trim(),
      avatarUrl: profile.picture || null,
    });
    await tx.eventAuth.createSession({
      applicantId: applicant.id,
      tokenHash,
      expiresAt,
    });
  });

  const sessionCookie = serializeCookie(EVENT_SESSION_COOKIE, rawSessionToken, {
    maxAge: SESSION_TTL_SECONDS,
    path: "/",
  });

  return {
    redirectUrl: buildEventRedirect(returnOrigin, { roleId }),
    cookies: [clearStateCookie, sessionCookie],
  };
}

export async function resolveApplicantFromRequest(
  store: StoreInput,
  request: Request,
): Promise<AuthenticatedApplicant> {
  const token = parseCookie(request.headers.get("cookie"), EVENT_SESSION_COOKIE);
  if (!token) {
    throw unauthorized("Sign in with your @kiit.ac.in Google account");
  }

  const tokenHash = await sha256Hex(token);
  const uow = resolveUnitOfWork(store);
  const applicant = await uow.eventAuth.findActiveApplicantByTokenHash(tokenHash);
  if (!applicant) {
    throw unauthorized("Your session has expired. Sign in again with @kiit.ac.in Google.");
  }

  if (!isKiitEmail(applicant.email)) {
    throw forbidden(`Only @${KIIT_EMAIL_DOMAIN} Google accounts are permitted`);
  }

  return {
    id: applicant.id,
    email: applicant.email,
    name: applicant.name,
    avatarUrl: applicant.avatarUrl,
  };
}

export async function signOutEventApplicant(
  store: StoreInput,
  request: Request,
): Promise<string> {
  const token = parseCookie(request.headers.get("cookie"), EVENT_SESSION_COOKIE);
  if (token) {
    const tokenHash = await sha256Hex(token);
    const uow = resolveUnitOfWork(store);
    await uow.eventAuth.deleteSessionByTokenHash(tokenHash);
  }
  return serializeCookie(EVENT_SESSION_COOKIE, "", {
    maxAge: 0,
    path: "/",
  });
}
