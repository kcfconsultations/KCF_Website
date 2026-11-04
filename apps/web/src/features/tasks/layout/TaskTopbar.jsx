import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, LogOut, Shield } from "lucide-react";

export default function TaskTopbar({ user, canAssign, page, busy, onSignOut }) {
  return (
    <header className="tasks-topbar">
      <span className="tasks-breadcrumb">
        KCF task workspace <span aria-hidden="true">/</span>{" "}
        <strong>{user ? page?.label || "Not found" : "Welcome"}</strong>
      </span>
      <div className="tasks-topbar-actions">
        {user && canAssign && (
          <Link to="/admin/dashboard">
            <Shield size={15} aria-hidden="true" />
            CMS admin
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
