import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../../../shared/api/client.js";
import { adminPages } from "../config/navigation.js";
import {
  createLoginPath,
  locationReturnTo,
  safeAdminReturnTo,
} from "../config/routes.js";

export default function useAdminWorkspace() {
  const [loginToken, setLoginToken] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const tab = location.pathname.split("/")[2] || "dashboard";
  const page = adminPages[tab];
  const [user, setUser] = useState(null);
  const [memberRedirect, setMemberRedirect] = useState(false);
  const [checking, setChecking] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [response, setResponse] = useState(null);
  const requestSequence = useRef(0);
  const contentLeaveGuard = useRef(null);
  const registerContentGuard = useCallback((guard) => {
    contentLeaveGuard.current = guard;
  }, []);
  const [offset, setOffset] = useState(0);
  const isOwner = user?.role === "owner";
  const allowed = page && (!page.ownerOnly || isOwner);
  const requestKey = tab + ":" + offset;
  const data = response?.key === requestKey ? response.value : null;
  const checkSession = useCallback(async () => {
    setChecking(true);
    setSessionError("");
    setMemberRedirect(false);
    try {
      setUser(await api("/admin/me"));
    } catch (e) {
      if (e.status === 403) {
        try {
          const taskMe = await api("/tasks/me");
          if (taskMe?.user?.role === "member") {
            setUser(null);
            setMemberRedirect(true);
            return;
          }
        } catch {
          // Fall through to signed-out state if task session check also fails.
        }
        setUser(null);
      } else if (e.status === 401) {
        setUser(null);
      } else {
        setSessionError(e.message);
      }
    } finally {
      setChecking(false);
    }
  }, []);
  useEffect(() => {
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute("content", "noindex, nofollow");
    void Promise.resolve().then(checkSession);
  }, [checkSession]);
  useEffect(() => {
    document.title = (page?.label || "Workspace") + " · KCF Administration";
  }, [page]);
  const refresh = useCallback(
    async function refresh(signal) {
      if (tab === "content" || !allowed) return;
      const sequence = ++requestSequence.current;
      const value = await api(
        "/admin/" +
          (tab === "admins" ? "invites" : tab) +
          (["inquiries", "audit"].includes(tab) ? "?offset=" + offset : ""),
        signal
          ? { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) }
          : {},
      );
      if (sequence === requestSequence.current && !signal?.aborted)
        setResponse({ key: requestKey, value });
    },
    [tab, offset, requestKey, allowed],
  );
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    void Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return;
        setResponse(null);
        setError("");
        setMessage("");
        return refresh(controller.signal);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => {
      controller.abort();
      requestSequence.current += 1;
    };
  }, [user, refresh]);
  async function run(fn, success = "Saved", shouldRefresh = true) {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
      if (success) setMessage(success);
      if (shouldRefresh) await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function signIn(returnTo) {
    return run(async () => {
      const target = safeAdminReturnTo(returnTo, window.location.origin);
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
    }, "Opening Google");
  }
  async function signOut() {
    if (contentLeaveGuard.current && !contentLeaveGuard.current()) return;
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api("/auth/sign-out", { method: "POST", body: "{}" });
      setUser(null);
      setLoginToken("");
      navigate(createLoginPath(locationReturnTo(location)), { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const guardNavigation = (event) => {
    const link = event.target.closest("a[href]");
    if (
      tab === "content" &&
      link &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      !link.getAttribute("href").startsWith("#") &&
      link.getAttribute("href") !== location.pathname &&
      contentLeaveGuard.current &&
      !contentLeaveGuard.current()
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  return {
    user,
    memberRedirect,
    checking,
    sessionError,
    checkSession,
    loginToken,
    setLoginToken,
    tab,
    page,
    isOwner,
    allowed,
    data,
    error,
    message,
    busy,
    run,
    offset,
    setOffset,
    registerContentGuard,
    guardNavigation,
    signIn,
    signOut,
  };
}
