import { adminPages } from "../config/navigation.js";

import React from "react";
import { Link } from "react-router-dom";

export default function AdminSidebar({ user, isOwner, tab, onNavigate }) {
  return (
    <aside className="admin-sidebar">
      <Link className="admin-brand" to="/admin/dashboard">
        <span className="admin-monogram">K</span>
        <span>
          KCF<span className="admin-brand-caption">Administration</span>
        </span>
      </Link>
      <nav aria-label="Admin sections">
        <span className="admin-nav-caption">Workspace</span>
        {Object.entries(adminPages)
          .filter(([, item]) => !item.ownerOnly || isOwner)
          .map(([name, item]) => {
            const Icon = item.icon;
            return (
              <React.Fragment key={name}>
                {name === "admins" && (
                  <span className="admin-nav-caption">Administration</span>
                )}
                <Link
                  to={"/admin/" + name}
                  aria-current={tab === name ? "page" : undefined}
                  onClick={(event) => {
                    if (
                      event.ctrlKey ||
                      event.metaKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    if (name === tab) event.preventDefault();
                    else onNavigate();
                  }}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              </React.Fragment>
            );
          })}
      </nav>
      <div className="admin-account">
        <span className="admin-avatar" aria-hidden="true">
          {(user.email || user.name || "K")[0].toUpperCase()}
        </span>
        <div>
          <strong>{user.email}</strong>
          <small>
            {user.name} · {user.role}
          </small>
        </div>
      </div>
    </aside>
  );
}
