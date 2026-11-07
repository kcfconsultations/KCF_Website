import React from "react";
import { ShieldCheck } from "lucide-react";
import Turnstile from "../../../shared/components/Turnstile.jsx";
import Button from "../components/Button.jsx";

export function MemberCheckingCard({
  mainId,
  label = "Checking session…",
}) {
  return (
    <main id={mainId} className="member-login" tabIndex={-1}>
      <div className="member-login-card">
        <p role="status">{label}</p>
      </div>
    </main>
  );
}

export function MemberSessionErrorCard({
  mainId,
  title = "Unable to check your session",
  error,
  onRetry,
}) {
  return (
    <main id={mainId} className="member-login" tabIndex={-1}>
      <div className="member-login-card">
        <h1>{title}</h1>
        <p className="member-muted">{error}</p>
        <Button variant="primary" onClick={onRetry}>
          Retry session check
        </Button>
      </div>
    </main>
  );
}

export default function MemberSignInCard({
  mainId,
  eyebrow,
  title,
  description,
  securityNote,
  busy,
  loginToken,
  onToken,
  onSignIn,
  error,
  message,
}) {
  const isLocalHost =
    Boolean(import.meta.env.DEV) ||
    (typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname === "[::1]" ||
        window.location.hostname.endsWith(".local") ||
        window.location.hostname.endsWith(".localhost")));

  return (
    <main id={mainId} className="member-login" tabIndex={-1}>
      <div className="member-login-card">
        <span className="member-monogram" aria-hidden="true">
          <img src="/kcf-logo.png" alt="" />
        </span>
        <p className="member-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="member-muted">{description}</p>

        {error && (
          <p role="alert" className="member-error">
            {error}
          </p>
        )}
        {message && <p role="status">{message}</p>}

        <Turnstile onToken={onToken} />

        <Button
          variant="primary"
          className="member-google"
          disabled={
            busy ||
            (Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY) &&
              !isLocalHost &&
              !loginToken)
          }
          onClick={onSignIn}
        >
          {busy ? "Opening Google…" : "Continue with Google"}
        </Button>

        <p className="member-login-note">
          <ShieldCheck size={15} aria-hidden="true" />
          {securityNote}
        </p>
      </div>
    </main>
  );
}
