import React from "react";
import useAdminWorkspace from "./hooks/useAdminWorkspace.js";
import AdminLayout from "./layout/AdminLayout.jsx";
import AdminWorkspace from "./layout/AdminWorkspace.jsx";
import AdminSignIn from "./auth/AdminSignIn.jsx";
import "./styles/admin.css";

export default function AdminApp() {
  const workspace = useAdminWorkspace();
  return (
    <AdminLayout workspace={workspace}>
      {workspace.user ? (
        <AdminWorkspace workspace={workspace} />
      ) : (
        <AdminSignIn
          checking={workspace.checking}
          busy={workspace.busy}
          loginToken={workspace.loginToken}
          onToken={workspace.setLoginToken}
          onSignIn={workspace.signIn}
          error={workspace.error}
          message={workspace.message}
        />
      )}
    </AdminLayout>
  );
}
