import { isOwnerRole } from "@kcf/contracts";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../../../../shared/api/client.js";
import useMemberAuthActions from "../../hooks/useMemberAuthActions.js";
import { adminPages } from "../config/navigation.js";
import { createLoginPath, safeAdminReturnTo } from "../config/routes.js";
import { showToast } from "../../components/toast.js";

export default function useAdminWorkspace() {
  const location = useLocation();
  const navigate = useNavigate();
  const tab = location.pathname.split("/")[2] || "dashboard";
  const page = adminPages[tab];

  const [user, setUser] = useState(null);
  const [deniedMember, setDeniedMember] = useState(null);
  const [checking, setChecking] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [response, setResponse] = useState(null);
  const [offset, setOffset] = useState(0);

  const requestSequence = useRef(0);
  const contentLeaveGuard = useRef(null);
  const registerContentGuard = useCallback((guard) => {
    contentLeaveGuard.current = guard;
  }, []);

  const isOwner = isOwnerRole(user?.role);
  const allowed = Boolean(page && (!page.ownerOnly || isOwner));
  const requestKey = `${tab}:${offset}`;
  const data = response?.key === requestKey ? response.value : null;

  const checkSession = useCallback(async () => {
    setChecking(true);
    setSessionError("");
    setDeniedMember(null);
    try {
      setUser(await api("/admin/me"));
    } catch (e) {
      if (e.status === 403) {
        try {
          const taskMe = await api("/tasks/me");
          if (taskMe?.user?.role === "member") {
            setUser(null);
            setDeniedMember(taskMe.user);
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
        showToast({
          type: "error",
          title: "Session data could not be loaded",
          message: e.message,
        });
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(checkSession);
  }, [checkSession]);

  useEffect(() => {
    document.title = `${page?.label || "Workspace"} · KCF Administration`;
  }, [page]);

  const refresh = useCallback(
    async function refresh(signal) {
      if (tab === "content" || tab === "settings" || !allowed) return;
      const sequence = ++requestSequence.current;
      const value = await api(
        "/admin/" +
          (tab === "admins" ? "invites" : tab) +
          (["inquiries", "audit"].includes(tab) ? "?offset=" + offset : ""),
        signal
          ? { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) }
          : {},
      );
      if (sequence === requestSequence.current && !signal?.aborted) {
        setResponse({ key: requestKey, value });
      }
    },
    [tab, offset, requestKey, allowed],
  );

  const auth = useMemberAuthActions({
    safeReturnTo: safeAdminReturnTo,
    createLoginUrl: createLoginPath,
    onAfterRefresh: () => refresh(),
    canLeave: () => !contentLeaveGuard.current || contentLeaveGuard.current(),
    onClearUser: () => {
      setUser(null);
      setDeniedMember(null);
    },
  });

  const { clearFeedback, reportLoadError } = auth;

  const retryData = useCallback(async () => {
    setResponse(null);
    clearFeedback();
    try {
      await refresh();
    } catch (error) {
      reportLoadError(error, "Administration data could not be loaded");
    }
  }, [clearFeedback, refresh, reportLoadError]);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    void Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return;
        setResponse(null);
        clearFeedback();
        return refresh(controller.signal);
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          reportLoadError(e, "Administration data could not be loaded");
        }
      });
    return () => {
      controller.abort();
      requestSequence.current += 1;
    };
  }, [user, refresh, clearFeedback, reportLoadError]);

  const guardNavigation = (event) => {
    const link = event.target.closest("a[href]");
    if (
      (tab === "content" || tab === "settings") &&
      link &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      !link.getAttribute("href").startsWith("#") &&
      link.getAttribute("href") !== location.pathname &&
      contentLeaveGuard.current
    ) {
      const result = contentLeaveGuard.current();
      if (result && typeof result.then === "function") {
        event.preventDefault();
        event.stopPropagation();
        const href = link.getAttribute("href");
        const target = link.getAttribute("target");
        void result.then((confirmed) => {
          if (!confirmed) return;
          if (target === "_blank") {
            window.open(href, "_blank", "noopener,noreferrer");
          } else if (/^https?:\/\//i.test(href)) {
            window.location.assign(href);
          } else {
            navigate(href);
          }
        });
      } else if (!result) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  };

  return {
    user,
    deniedMember,
    checking,
    sessionError,
    checkSession,
    tab,
    page,
    isOwner,
    allowed,
    data,
    refresh,
    retryData,
    offset,
    setOffset,
    registerContentGuard,
    guardNavigation,
    ...auth,
  };
}
