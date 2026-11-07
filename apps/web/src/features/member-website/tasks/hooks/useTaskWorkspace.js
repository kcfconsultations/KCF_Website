import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../../../shared/api/client.js";
import { taskPages } from "../config/navigation.js";
import {
  createTasksLoginPath,
  locationReturnTo,
  safeTasksReturnTo,
} from "../config/routes.js";

export default function useTaskWorkspace() {
  const [loginToken, setLoginToken] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const tab = location.pathname.split("/")[2] || "overview";
  const page = taskPages[tab];

  const [meData, setMeData] = useState(null);
  const [checking, setChecking] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const user = meData?.user || null;
  const isOwner = user?.role === "owner";
  const canAssign = user?.role === "owner" || user?.role === "editor";
  const allowed = Boolean(
    page &&
      (!page.ownerOnly || isOwner) &&
      (!page.assignerOnly || canAssign),
  );

  const checkSession = useCallback(async () => {
    setChecking(true);
    setSessionError("");
    try {
      const payload = await api("/tasks/me");
      setMeData(payload);
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        setMeData(null);
      } else {
        setSessionError(e.message);
      }
    } finally {
      setChecking(false);
    }
  }, []);

  const refreshSummary = useCallback(async () => {
    try {
      const payload = await api("/tasks/me");
      setMeData(payload);
      return payload;
    } catch (e) {
      if (e.status === 401 || e.status === 403) setMeData(null);
      throw e;
    }
  }, []);

  const clearFeedback = useCallback(() => {
    setError("");
    setMessage("");
  }, []);

  useEffect(() => {
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute("content", "noindex, nofollow");
    void Promise.resolve().then(checkSession);
  }, [checkSession]);

  useEffect(() => {
    document.title = (page?.label || "Tasks") + " · KCF Tasks & Contributions";
  }, [page]);

  async function run(fn, success = "Saved", shouldRefreshSummary = true) {
    if (busy) return null;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await fn();
      if (success) setMessage(success);
      if (shouldRefreshSummary) await refreshSummary();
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
        const target = safeTasksReturnTo(returnTo, window.location.origin);
        const isLocal =
          Boolean(import.meta.env.DEV) ||
          (typeof window !== "undefined" &&
            (window.location.hostname === "localhost" ||
              window.location.hostname === "127.0.0.1" ||
              window.location.hostname === "[::1]" ||
              window.location.hostname.endsWith(".local") ||
              window.location.hostname.endsWith(".localhost")));
        const token = loginToken || (isLocal ? "local-dev-bypass" : "");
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
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api("/auth/sign-out", { method: "POST", body: "{}" });
      setMeData(null);
      setLoginToken("");
      navigate(createTasksLoginPath(locationReturnTo(location)), {
        replace: true,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return {
    user,
    meData,
    checking,
    sessionError,
    checkSession,
    refreshSummary,
    clearFeedback,
    loginToken,
    setLoginToken,
    tab,
    page,
    isOwner,
    canAssign,
    allowed,
    error,
    setError,
    message,
    setMessage,
    busy,
    run,
    signIn,
    signOut,
  };
}
