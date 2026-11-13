import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../../../shared/api/client.js";
import { locationReturnTo } from "../lib/routeHelpers.js";
import { showToast } from "../components/toast.js";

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
  const [loadError, setLoadError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute("content", "noindex, nofollow");
  }, []);

  const clearFeedback = useCallback(() => {
    setLoadError(null);
  }, []);

  const notifyError = useCallback((message, title = "Action failed") => {
    showToast({ type: "error", title, message });
  }, []);

  const notifySuccess = useCallback((message, title = "Success") => {
    showToast({ type: "success", title, message });
  }, []);

  const reportLoadError = useCallback(
    (error, title = "Workspace data could not be loaded") => {
      const message = error?.message || String(error);
      setLoadError({ title, message });
      notifyError(message, title);
    },
    [notifyError],
  );

  const clearLoadError = useCallback(() => setLoadError(null), []);

  async function run(fn, success = "Saved", shouldRefresh = true) {
    if (busy) return null;
    setBusy(true);
    try {
      const result = await fn();
      if (shouldRefresh && onAfterRefresh) await onAfterRefresh();
      if (success) notifySuccess(success);
      return result;
    } catch (e) {
      notifyError(e.message);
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
    if (canLeave && !(await canLeave())) return;
    if (busy) return;
    setBusy(true);
    try {
      await api("/auth/sign-out", { method: "POST", body: "{}" });
      onClearUser();
      setLoginToken("");
      navigate(createLoginUrl(locationReturnTo(location)), { replace: true });
    } catch (e) {
      notifyError(e.message, "Sign out failed");
    } finally {
      setBusy(false);
    }
  }

  return {
    loginToken,
    setLoginToken,
    loadError,
    reportLoadError,
    clearLoadError,
    notifyError,
    notifySuccess,
    busy,
    clearFeedback,
    run,
    signIn,
    signOut,
  };
}
