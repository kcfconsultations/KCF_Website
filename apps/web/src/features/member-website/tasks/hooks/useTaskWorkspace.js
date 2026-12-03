import { isCmsRole, isOwnerRole } from "@kcf/contracts";
import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../../../../shared/api/client.js";
import useMemberAuthActions from "../../hooks/useMemberAuthActions.js";
import { taskPages } from "../config/navigation.js";
import {
  createTasksLoginPath,
  safeTasksReturnTo,
} from "../config/routes.js";
import { showToast } from "../../components/toast.js";

export default function useTaskWorkspace() {
  const location = useLocation();
  const tab = location.pathname.split("/")[2] || "overview";
  const page = taskPages[tab];

  const [meData, setMeData] = useState(null);
  const [checking, setChecking] = useState(true);
  const [sessionError, setSessionError] = useState("");

  const user = meData?.user || null;
  const isOwner = isOwnerRole(user?.role);
  const canAssign = isCmsRole(user?.role);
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

  const authActions = useMemberAuthActions({
    safeReturnTo: safeTasksReturnTo,
    createLoginUrl: createTasksLoginPath,
    onAfterRefresh: refreshSummary,
    onClearUser: () => setMeData(null),
  });

  useEffect(() => {
    void Promise.resolve().then(checkSession);
  }, [checkSession]);

  useEffect(() => {
    document.title = (page?.label || "Tasks") + " · KCF Tasks & Contributions";
  }, [page]);

  return {
    user,
    meData,
    checking,
    sessionError,
    checkSession,
    refreshSummary,
    clearFeedback: authActions.clearFeedback,
    loginToken: authActions.loginToken,
    setLoginToken: authActions.setLoginToken,
    tab,
    page,
    isOwner,
    canAssign,
    allowed,
    loadError: authActions.loadError,
    reportLoadError: authActions.reportLoadError,
    clearLoadError: authActions.clearLoadError,
    notifyError: authActions.notifyError,
    notifySuccess: authActions.notifySuccess,
    busy: authActions.busy,
    run: authActions.run,
    signIn: authActions.signIn,
    signOut: authActions.signOut,
  };
}
