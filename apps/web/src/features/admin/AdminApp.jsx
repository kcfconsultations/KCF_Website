import React from "react";
import useAdminWorkspace from "./hooks/useAdminWorkspace.js";
import AdminShell from "./layout/AdminShell.jsx";
import AdminWorkspace from "./layout/AdminWorkspace.jsx";
import SignInPage from "./pages/sign-in/SignInPage.jsx";
import "./styles/admin.css";

export default function AdminApp() {
  const workspace = useAdminWorkspace();
  return (
    <AdminShell workspace={workspace}>
      {workspace.user ? (
        <AdminWorkspace workspace={workspace} />
      ) : (
        <SignInPage
          checking={workspace.checking}
          busy={workspace.busy}
          loginToken={workspace.loginToken}
          onToken={workspace.setLoginToken}
          onSignIn={workspace.signIn}
          error={workspace.error}
          message={workspace.message}
        />
      )}
    </AdminShell>
  );
}
