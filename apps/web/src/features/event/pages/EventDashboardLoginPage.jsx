import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, Loader2, Shield } from "lucide-react";
import Turnstile from "../../../shared/components/Turnstile.jsx";
import {
  fetchEventStaffMe,
  startStaffGoogleSignIn,
} from "../services/recruitment-client.js";
import { eventPath } from "../event.manifest.js";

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

function GoogleMark() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.61l4 3.11C6.23 6.87 8.88 4.76 12 4.76Z"
      />
    </svg>
  );
}

export default function EventDashboardLoginPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
    setError("");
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
        setError("Could not start Google sign-in. Please try again.");
        setBusy(false);
      }
    } catch (err) {
      setError(
        err?.message || "Could not start Google sign-in. Please try again.",
      );
      setTurnstileReset((k) => k + 1);
      setTurnstileToken("");
      setBusy(false);
    }
  }

  return (
    <div
      data-page="event-dashboard-login"
      className="relative flex min-h-dvh flex-col bg-[#070709] text-[#F0EDE5]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(237,35,56,0.12),transparent_55%)]"
      />

      <header className="relative z-10 border-b border-white/[0.06] bg-[#070709]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to={eventPath()}
            className="ev-btn-glass inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs"
          >
            <ArrowLeft
              className="h-3.5 w-3.5 text-[#ED2338]"
              aria-hidden="true"
            />
            <span>Event page</span>
          </Link>

          <span className="ev-heading-font text-sm font-semibold tracking-tight text-[#F0EDE5]">
            KCF Event Operations
          </span>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-12">
        {checking ? (
          <div className="flex flex-col items-center gap-3 text-sm text-[#94a3b8]">
            <Loader2
              className="h-6 w-6 animate-spin text-[#ED2338]"
              aria-hidden="true"
            />
            <span>Checking KCF staff session…</span>
          </div>
        ) : (
          <div className="w-full max-w-md rounded-3xl border border-white/[0.09] bg-[#111115] p-8 shadow-[0_24px_64px_rgba(0,0,0,0.6)]">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-[#1B1B20]">
                <img
                  src="/kcf-logo.png"
                  alt="KCF Logo"
                  className="h-6 w-6 object-contain"
                />
              </span>
              <div>
                <span className="ev-mono block text-[11px] font-medium tracking-[0.16em] text-[#ED2338] uppercase">
                  Event Operations
                </span>
                <h1 className="ev-heading-font text-2xl font-semibold tracking-tight text-[#fafafa]">
                  Staff Sign-In
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#94a3b8]">
              Sign in with your invited KCF Google account to access
              registrations, QR attendance, proctoring, and nominations.
            </p>

            {error ? (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#ED2338]/40 bg-[#ED2338]/15 p-3.5 text-sm text-[#F0EDE5]"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#ED2338]"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </div>
            ) : null}

            {needsTurnstile ? (
              <div className="mt-5">
                <Turnstile
                  onToken={setTurnstileToken}
                  resetKey={turnstileReset}
                />
              </div>
            ) : null}

            <div className="mt-6">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy || (needsTurnstile && !turnstileToken)}
                data-part="event-staff-google-signin"
                className="ev-google-btn cursor-pointer"
              >
                {busy ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <GoogleMark />
                )}
                <span>
                  {busy
                    ? "Redirecting to Google…"
                    : "Continue with KCF Google"}
                </span>
              </button>
            </div>

            <div className="mt-6 flex items-center gap-2 border-t border-white/[0.06] pt-4 text-xs text-[#777777]">
              <Shield className="h-3.5 w-3.5 shrink-0 text-[#777777]" aria-hidden="true" />
              <span>
                Student applicant? Register on{" "}
                <Link
                  to={eventPath()}
                  className="text-[#F0EDE5] underline underline-offset-2 hover:text-[#ED2338]"
                >
                  the event page
                </Link>
                .
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
