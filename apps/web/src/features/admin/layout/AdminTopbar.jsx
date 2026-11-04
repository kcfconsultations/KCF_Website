import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CheckSquare, LogOut } from "lucide-react";

export default function AdminTopbar({ user, page, busy, onSignOut }) {
  return (
    <header className="admin-topbar">
      <span className="admin-breadcrumb">
        KCF workspace <span aria-hidden="true">/</span>{" "}
        <strong>{user ? page?.label || "Not found" : "Welcome"}</strong>
      </span>
      <div className="admin-topbar-actions">
        {user && (
          <Link to="/tasks/overview">
            <CheckSquare size={15} aria-hidden="true" />
            Task workspace
          </Link>
        )}
        <Link to="/">
          Public website <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
        {user && (
          <button disabled={busy} type="button" onClick={onSignOut}>
            <LogOut size={15} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        )}
      </div>
    </header>
  );
}
