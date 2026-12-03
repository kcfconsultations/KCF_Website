import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { KIIT_EMAIL_DOMAIN } from "@kcf/contracts";
import Turnstile from "../../../shared/components/Turnstile.jsx";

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

export default function ApplicantAuthGate({
  open,
  authError,
  authBusy,
  needsLoginTurnstile,
  loginTurnstileToken,
  loginTurnstileReset,
  onLoginTurnstileToken,
  onSignIn,
}) {
  return (
    <div data-part="applicant-auth-gate" className="space-y-5">
      <div className="rounded-2xl border border-white/[0.08] bg-[#0D0D0D] p-6">
        <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#ED2338]/30 bg-[#ED2338]/12 text-[#ED2338]">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>

        <h3 className="ev-heading-font text-xl font-medium text-[#F0EDE5]">
          Sign in with your KIIT Google account
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#A3A3A3]">
          To prevent duplicate entries and tie every QR pass to one verified
          student, registration and pass access require your official{" "}
          <span className="ev-mono text-[#F0EDE5]">@{KIIT_EMAIL_DOMAIN}</span>{" "}
          email.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1 text-xs text-[#D4D4D4]">
            <Lock className="h-3 w-3 text-[#ED2338]" aria-hidden="true" />
            Roll No. auto-locked
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1 text-xs text-[#D4D4D4]">
            <CheckCircle2
              className="h-3 w-3 text-[#4ade80]"
              aria-hidden="true"
            />
            One-time submission
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1 text-xs text-[#D4D4D4]">
            <Mail className="h-3 w-3 text-[#ED2338]" aria-hidden="true" />
            Instant QR pass
          </span>
        </div>

        {authError ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#ED2338]/40 bg-[#ED2338]/15 p-3.5 text-sm text-[#F0EDE5]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#ED2338]"
              aria-hidden="true"
            />
            <span>{authError}</span>
          </div>
        ) : null}

        {open && needsLoginTurnstile ? (
          <div className="mt-5">
            <Turnstile
              onToken={onLoginTurnstileToken}
              resetKey={loginTurnstileReset}
            />
          </div>
        ) : null}

        <div className="mt-6">
          <button
            type="button"
            onClick={onSignIn}
            disabled={authBusy || (needsLoginTurnstile && !loginTurnstileToken)}
            data-part="applicant-google-signin"
            className="ev-google-btn cursor-pointer"
          >
            {authBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <GoogleMark />
            )}
            <span>
              {authBusy
                ? "Redirecting to Google…"
                : `Continue with @${KIIT_EMAIL_DOMAIN} Google`}
            </span>
          </button>
        </div>

        <p className="mt-4 text-center text-xs leading-relaxed text-[#777777]">
          First-time sign-in registers your KIIT email automatically—no password
          or invite needed. Already registered? Sign in to view your QR pass.
        </p>
      </div>
    </div>
  );
}
