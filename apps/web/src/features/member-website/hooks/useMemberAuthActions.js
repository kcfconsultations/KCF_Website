import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../../../shared/api/client.js";
import { locationReturnTo } from "../lib/routeHelpers.js";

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

export default function useMemberAuthActions({
  safeReturnTo,
  createLoginUrl,
  onAfterRefresh,
  canLeave,
  onClearUser,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [loginToken, setLoginToken] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute("content", "noindex, nofollow");
  }, []);

  const clearFeedback = useCallback(() => {
    setError("");
    setMessage("");
  }, []);

  async function run(fn, success = "Saved", shouldRefresh = true) {
    if (busy) return null;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await fn();
      if (success) setMessage(success);
      if (shouldRefresh && onAfterRefresh) await onAfterRefresh();
      return result;
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  function signIn(returnTo) {
    return run(
      async () => {
        const target = safeReturnTo(returnTo, window.location.origin);
        const token = loginToken || (isLocalDevHost() ? "local-dev-bypass" : "");
        const result = await api("/auth/sign-in/social", {
          method: "POST",
          headers: token ? { "X-Turnstile-Token": token } : {},
          body: JSON.stringify({
            provider: "google",
            callbackURL: window.location.origin + target,
          }),
        });
        if (result.url) window.location.assign(result.url);
      },
      "Opening Google",
      false,
    );
  }

  async function signOut() {
    if (canLeave && !canLeave()) return;
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api("/auth/sign-out", { method: "POST", body: "{}" });
      onClearUser();
      setLoginToken("");
      navigate(createLoginUrl(locationReturnTo(location)), { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return {
    loginToken,
    setLoginToken,
    error,
    setError,
    message,
    setMessage,
    busy,
    clearFeedback,
    run,
    signIn,
    signOut,
  };
}
