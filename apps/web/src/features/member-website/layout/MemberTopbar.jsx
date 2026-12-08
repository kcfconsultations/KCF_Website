import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, LogOut } from "lucide-react";
import WorkspaceThemeToggle from "../components/WorkspaceThemeToggle.jsx";

export default function MemberTopbar({
  breadcrumbRoot = "KCF workspace",
  breadcrumbCurrent = "Workspace",
  switchLink = null,
  eventDashboardLink = null,
  user,
  busy,
  onSignOut,
  theme,
  onToggleTheme,
}) {
  const SwitchIcon = switchLink?.icon;
  const EventDashboardIcon = eventDashboardLink?.icon;

  return (
    <header className="member-topbar">
      <div className="member-breadcrumb">
        <span>{breadcrumbRoot}</span>
        {user && (
          <>
            <span aria-hidden="true">/</span>
            <strong>{breadcrumbCurrent}</strong>
          </>
        )}
      </div>

      <div className="member-topbar-actions">
        {switchLink && (
          <Link
            to={switchLink.to}
            className={`member-nav-link-switch ${switchLink.className || ""}`.trim()}
          >
            {SwitchIcon && <SwitchIcon size={14} aria-hidden="true" />}
            {switchLink.label}
          </Link>
        )}

        {eventDashboardLink && (
          <a
            href={eventDashboardLink.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`member-nav-link-switch ${eventDashboardLink.className || ""}`.trim()}
          >
            {EventDashboardIcon && (
              <EventDashboardIcon size={14} aria-hidden="true" />
            )}
            {eventDashboardLink.label}
          </a>
        )}

        <Link to="/" className="member-nav-link-public">
          Public website
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>

        <WorkspaceThemeToggle theme={theme} onToggle={onToggleTheme} />

        {user && (
          <button type="button" disabled={busy} onClick={onSignOut}>
            <LogOut size={15} aria-hidden="true" />
            Sign out
          </button>
        )}
      </div>
    </header>
  );
}
