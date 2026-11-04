import React from "react";
import { ShieldCheck } from "lucide-react";
import Turnstile from "../../../../shared/components/Turnstile.jsx";

const isLocal =
  Boolean(import.meta.env.DEV) ||
  (typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname === "[::1]" ||
      window.location.hostname.endsWith(".local") ||
      window.location.hostname.endsWith(".localhost")));

export default function TaskSignInPage({
  busy,
  loginToken,
  onToken,
  onSignIn,
  error,
  message,
}) {
  return (
    <main id="tasks-main" className="tasks-login" tabIndex={-1}>
      <div className="tasks-login-card">
        <span className="tasks-monogram">K</span>
        <p className="tasks-eyebrow">KCF TASKS & CONTRIBUTIONS</p>
        <h1>Member workspace sign in</h1>
        <p className="tasks-muted">
          Sign in with your invited Google account to view assigned tasks,
          submit deliverables, and track your monthly contribution points.
        </p>
        {!isLocal && <Turnstile onToken={onToken} />}
        <button
          type="button"
          className="tasks-primary tasks-google"
          disabled={busy || (!isLocal && !loginToken)}
          onClick={onSignIn}
        >
          Continue with Google
        </button>
        <p role="alert" className="tasks-error">
          {error}
        </p>
        <p role="status">{message}</p>
        <div className="tasks-login-note">
          <ShieldCheck size={16} aria-hidden="true" /> Invitation-only member
          access · Private contribution ledger
        </div>
      </div>
    </main>
  );
}
