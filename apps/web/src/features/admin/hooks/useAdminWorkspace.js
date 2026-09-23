import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../../../shared/api/client.js";
import { adminPages } from "../config/navigation.js";

export default function useAdminWorkspace() {
  const [loginToken, setLoginToken] = useState("");
  const location = useLocation();
  const tab = location.pathname.split("/")[2] || "dashboard";
  const page = adminPages[tab];
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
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
  useEffect(() => {
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute("content", "noindex, nofollow");
    void api("/admin/me")
      .then(setUser)
      .catch((e) => setError(e.message))
      .finally(() => setChecking(false));
  }, []);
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

  function signIn() {
    return run(async () => {
      const result = await api("/auth/sign-in/social", {
        method: "POST",
        headers: { "X-Turnstile-Token": loginToken },
        body: JSON.stringify({
          provider: "google",
          callbackURL: window.location.origin + "/admin/dashboard",
        }),
      });
      if (result.url) window.location.assign(result.url);
    }, "Opening Google");
  }
  function signOut() {
    if (contentLeaveGuard.current && !contentLeaveGuard.current()) return;
    return run(
      async () => {
        await api("/auth/sign-out", { method: "POST", body: "{}" });
        setUser(null);
        setLoginToken("");
      },
      "Signed out",
      false,
    );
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
    checking,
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
