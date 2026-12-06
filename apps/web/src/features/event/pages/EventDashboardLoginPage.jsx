import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Loader2 } from "lucide-react";
import Turnstile from "../../../shared/components/Turnstile.jsx";
import {
  fetchEventStaffMe,
  startStaffGoogleSignIn,
} from "../services/recruitment-client.js";
import {
  eventPath,
  isEventHost,
  MAIN_SITE_ORIGIN,
} from "../event.manifest.js";
import EventToast from "../dashboard/EventToast.jsx";
import { showEventToast } from "../dashboard/event-toast.js";

function isLocalDevHost() {
  return (
    Boolean(import.meta.env.DEV) ||
    (typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname === "[::1]" ||
        window.location.hostname.endsWith(".local") ||
        window.location.hostname.endsWith(".localhost")))
  );
}

export default function EventDashboardLoginPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const isLocalHost = isLocalDevHost();
  const needsTurnstile =
    Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY) && !isLocalHost;

  useEffect(() => {
    let active = true;
    fetchEventStaffMe()
      .then((me) => {
        if (!active) return;
        if (me?.id) {
          navigate(eventPath("dashboard"), { replace: true });
        } else {
          setChecking(false);
        }
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function handleGoogleSignIn() {
    setBusy(true);
    try {
      const token = isLocalHost ? "local-dev-bypass" : turnstileToken;
      const res = await startStaffGoogleSignIn({
        callbackURL: `${window.location.origin}${eventPath("dashboard")}`,
        turnstileToken: token,
      });
      if (res?.url) {
        window.location.assign(res.url);
      } else {
        showEventToast({
          type: "error",
          title: "Sign-in failed",
          message: "Could not start Google sign-in.",
        });
        setBusy(false);
      }
    } catch (err) {
      showEventToast({
        type: "error",
        title: "Sign-in failed",
        message: err?.message || "Could not start Google sign-in.",
      });
      setTurnstileReset((k) => k + 1);
      setTurnstileToken("");
      setBusy(false);
    }
  }

  return (
    <div
      data-page="event-dashboard-login"
      className="flex min-h-dvh flex-col bg-[var(--ev-dash-canvas)] text-[var(--ev-dash-ink)]"
    >
      <EventToast />

      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[var(--ev-dash-canvas)]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <Link
              to={eventPath()}
              className="ev-btn-glass inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 text-[#dc2626]"
                aria-hidden="true"
              />
              <span>Event page</span>
            </Link>
            <span className="text-xs font-medium text-[var(--ev-dash-muted)]">
              KCF workspace
            </span>
          </div>

          {isEventHost() ? (
            <a
              href={MAIN_SITE_ORIGIN}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#cbd5e1] transition-colors hover:text-white"
            >
              <span>Public website</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#cbd5e1] transition-colors hover:text-white"
            >
              <span>Public website</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </header>

      <main className="grid flex-1 place-items-center px-5 py-10">
        {checking ? (
          <div className="w-full max-w-[455px] rounded-[14px] border border-white/[0.08] bg-[var(--ev-dash-surface)] p-9 shadow-[0_12px_48px_rgba(0,0,0,0.3)]">
            <p className="flex items-center gap-2.5 text-[13px] text-[var(--ev-dash-muted)]">
              <Loader2
                className="h-4 w-4 animate-spin text-[#dc2626]"
                aria-hidden="true"
              />
              <span>Checking session…</span>
            </p>
          </div>
        ) : (
          <div className="w-full max-w-[455px] rounded-[14px] border border-white/[0.08] bg-[var(--ev-dash-surface)] p-9 shadow-[0_12px_48px_rgba(0,0,0,0.3)]">
            <span
              className="mb-6 inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-white/[0.08] bg-[var(--ev-dash-well)]"
              aria-hidden="true"
            >
              <img
                src="/kcf-logo.png"
                alt=""
                className="h-[30px] w-[30px] object-contain"
              />
            </span>

            <p className="ev-mono text-[11px] font-semibold tracking-[0.12em] text-[#cbd5e1] uppercase">
              KCF EVENTS
            </p>

            <h1 className="mt-1.5 text-[25px] leading-[1.25] font-semibold tracking-[-0.03em] text-white">
              Event dashboard sign in
            </h1>

            <p className="mt-3.5 mb-5 text-[13px] leading-relaxed text-[var(--ev-dash-muted)]">
              Welcome back. Sign in to manage recruitment.
            </p>

            {needsTurnstile ? (
              <div className="mb-4">
                <Turnstile
                  onToken={setTurnstileToken}
                  resetKey={turnstileReset}
                />
              </div>
            ) : null}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy || (needsTurnstile && !turnstileToken)}
              data-part="event-staff-google-signin"
              className="mt-4 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#dc2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#b91c1c] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>{busy ? "Opening Google…" : "Continue with Google"}</span>
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
