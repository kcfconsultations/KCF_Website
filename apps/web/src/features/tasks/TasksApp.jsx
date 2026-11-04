import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import useTaskWorkspace from "./hooks/useTaskWorkspace.js";
import TaskShell from "./layout/TaskShell.jsx";
import TaskWorkspace from "./layout/TaskWorkspace.jsx";
import TaskSignInPage from "./pages/sign-in/TaskSignInPage.jsx";
import {
  createTasksLoginPath,
  isProtectedTasksPath,
  isTasksLoginPath,
  locationReturnTo,
  safeTasksReturnTo,
  TASKS_OVERVIEW_PATH,
  TASKS_ROOT_PATH,
} from "./config/routes.js";
import "./styles/tasks.css";

export default function TasksApp() {
  const workspace = useTaskWorkspace();
  const location = useLocation();
  const login = isTasksLoginPath(location.pathname);
  const origin =
    typeof window === "undefined" ? "http://localhost" : window.location.origin;
  const returnTo = safeTasksReturnTo(
    new URLSearchParams(location.search).get("returnTo"),
    origin,
  );

  if (location.pathname === TASKS_ROOT_PATH) {
    return <Navigate replace to={TASKS_OVERVIEW_PATH} />;
  }

  if (workspace.checking) {
    return (
      <TaskShell workspace={workspace}>
        <main id="tasks-main" className="tasks-login" tabIndex={-1}>
          <div className="tasks-login-card">
            <p role="status">Checking member session…</p>
          </div>
        </main>
      </TaskShell>
    );
  }

  if (workspace.sessionError) {
    return (
      <TaskShell workspace={workspace}>
        <main id="tasks-main" className="tasks-login" tabIndex={-1}>
          <div className="tasks-login-card">
            <h1>Unable to verify your session</h1>
            <p className="tasks-muted">{workspace.sessionError}</p>
            <button
              type="button"
              className="tasks-primary"
              onClick={workspace.checkSession}
            >
              Retry session check
            </button>
          </div>
        </main>
      </TaskShell>
    );
  }

  if (login && workspace.user) {
    return <Navigate replace to={returnTo} />;
  }

  if (isProtectedTasksPath(location.pathname) && !workspace.user) {
    return (
      <Navigate
        replace
        to={createTasksLoginPath(locationReturnTo(location))}
      />
    );
  }

  return (
    <TaskShell workspace={workspace}>
      {login ? (
        <TaskSignInPage
          busy={workspace.busy}
          loginToken={workspace.loginToken}
          onToken={workspace.setLoginToken}
          onSignIn={() => workspace.signIn(returnTo)}
          error={workspace.error}
          message={workspace.message}
        />
      ) : (
        <TaskWorkspace workspace={workspace} />
      )}
    </TaskShell>
  );
}
