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

export default function AdminSignIn({
  busy,
  loginToken,
  onToken,
  onSignIn,
  error,
  message,
}) {
  return (
    <main id="admin-main" className="admin-login" tabIndex={-1}>
      <div className="admin-login-card">
        <span className="admin-monogram">K</span>
        <p className="admin-eyebrow">KCF ADMINISTRATION</p>
        <h1>Administrator sign in</h1>
        <p className="admin-muted">
          Welcome back. Use the Google account invited by a KCF owner to access
          your workspace.
        </p>
        {!isLocal && <Turnstile onToken={onToken} />}
        <button
          className="admin-primary admin-google"
          disabled={busy || (!isLocal && !loginToken)}
          onClick={onSignIn}
        >
          Continue with Google
        </button>
        <p role="alert" className="admin-error">
          {error}
        </p>
        <p role="status">{message}</p>
        <div className="admin-login-note">
          <ShieldCheck size={16} aria-hidden="true" /> Invitation-only access ·
          Secure Google sign-in
        </div>
      </div>
    </main>
  );
}
