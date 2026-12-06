import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import Turnstile from "../../../shared/components/Turnstile.jsx";
import Button from "../components/Button.jsx";

export function MemberCheckingCard({
  mainId,
  label = "Checking session…",
}) {
  return (
    <main id={mainId} className="member-login" tabIndex={-1}>
      <div className="member-login-card">
        <p className="member-muted">{label}</p>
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

export function MemberAccessDeniedCard({
  mainId,
  eyebrow = "ACCESS DENIED",
  title = "Administrator access required",
  email,
  busy = false,
  workspaceTo = "/tasks/overview",
  workspaceLabel = "Open task workspace",
  onSignOut,
}) {
  return (
    <main id={mainId} className="member-login" tabIndex={-1}>
      <div className="member-login-card" role="alert">
        <span className="member-denied-icon" aria-hidden="true">
          <ShieldAlert size={22} />
        </span>
        <p className="member-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="member-muted">
          {email ? (
            <>
              <strong>{email}</strong> is signed in with member access only and
              does not have permission to open the KCF administration panel.
            </>
          ) : (
            "Your Google account is signed in with member access only and does not have permission to open the KCF administration panel."
          )}
        </p>

        <div className="member-login-actions">
          <Link to={workspaceTo} className="member-btn member-btn-primary">
            {workspaceLabel}
          </Link>
          {onSignOut && (
            <Button variant="secondary" disabled={busy} onClick={onSignOut}>
              {busy ? "Signing out…" : "Sign out & switch account"}
            </Button>
          )}
        </div>

        <p className="member-login-note">
          <ShieldCheck size={15} aria-hidden="true" />
          Only invited editors and owners can access KCF Administration.
        </p>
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

        {!isLocalHost && <Turnstile onToken={onToken} />}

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

        {securityNote ? (
          <p className="member-login-note">
            <ShieldCheck size={15} aria-hidden="true" />
            {securityNote}
          </p>
        ) : null}
      </div>
    </main>
  );
}
