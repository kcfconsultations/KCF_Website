import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import useAdminWorkspace from "./hooks/useAdminWorkspace.js";
import AdminShell from "./layout/AdminShell.jsx";
import AdminWorkspace from "./layout/AdminWorkspace.jsx";
import SignInPage from "./pages/sign-in/SignInPage.jsx";
import {
  ADMIN_DASHBOARD_PATH,
  ADMIN_ROOT_PATH,
  createLoginPath,
  isAdminLoginPath,
  isProtectedAdminPath,
  locationReturnTo,
  safeAdminReturnTo,
} from "./config/routes.js";
import "./styles/admin.css";

export default function AdminApp() {
  const workspace = useAdminWorkspace();
  const location = useLocation();
  const login = isAdminLoginPath(location.pathname);
  const origin =
    typeof window === "undefined" ? "http://localhost" : window.location.origin;
  const returnTo = safeAdminReturnTo(
    new URLSearchParams(location.search).get("returnTo"),
    origin,
  );

  if (location.pathname === ADMIN_ROOT_PATH)
    return <Navigate replace to={ADMIN_DASHBOARD_PATH} />;

  if (workspace.checking)
    return (
      <AdminShell workspace={workspace}>
        <main id="admin-main" className="admin-login" tabIndex={-1}>
          <div className="admin-login-card">
            <p role="status">Checking session…</p>
          </div>
        </main>
      </AdminShell>
    );

  if (workspace.memberRedirect)
    return <Navigate replace to="/tasks/overview" />;

  if (workspace.sessionError)
    return (
      <AdminShell workspace={workspace}>
        <main id="admin-main" className="admin-login" tabIndex={-1}>
          <div className="admin-login-card">
            <h1>Unable to check your session</h1>
            <p className="admin-muted">{workspace.sessionError}</p>
            <button className="admin-primary" onClick={workspace.checkSession}>
              Retry session check
            </button>
          </div>
        </main>
      </AdminShell>
    );

  if (login && workspace.user) return <Navigate replace to={returnTo} />;

  if (isProtectedAdminPath(location.pathname) && !workspace.user)
    return <Navigate replace to={createLoginPath(locationReturnTo(location))} />;

  return (
    <AdminShell workspace={workspace}>
      {login ? (
        <SignInPage
          busy={workspace.busy}
          loginToken={workspace.loginToken}
          onToken={workspace.setLoginToken}
          onSignIn={() => workspace.signIn(returnTo)}
          error={workspace.error}
          message={workspace.message}
        />
      ) : (
        <AdminWorkspace workspace={workspace} />
      )}
    </AdminShell>
  );
}
