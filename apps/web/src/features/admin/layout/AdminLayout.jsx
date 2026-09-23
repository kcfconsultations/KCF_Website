import React from "react";
import AdminSidebar from "./AdminSidebar.jsx";
import AdminTopbar from "./AdminTopbar.jsx";

export default function AdminLayout({ workspace, children }) {
  const { user, owners, tab, page, busy, setOffset, guardNavigation, signOut } =
    workspace;
  return (
    <div
      className={
        "kcf-admin " + (user ? "admin-authenticated" : "admin-signed-out")
      }
      data-component="admin-workspace"
      onClickCapture={guardNavigation}
    >
      <a className="admin-skip" href="#admin-main">
        Skip to workspace
      </a>
      {user && (
        <AdminSidebar
          user={user}
          owners={owners}
          tab={tab}
          onNavigate={() => setOffset(0)}
        />
      )}
      <div className="admin-body">
        <AdminTopbar user={user} page={page} busy={busy} onSignOut={signOut} />
        {children}
      </div>
    </div>
  );
}
