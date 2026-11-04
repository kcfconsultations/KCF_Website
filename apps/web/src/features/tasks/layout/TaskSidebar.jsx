import React from "react";
import { Link } from "react-router-dom";
import { taskPages } from "../config/navigation.js";

export default function TaskSidebar({
  user,
  isOwner,
  canAssign,
  tab,
  actionNeededCount = 0,
  pendingReviewsCount = 0,
  onNavigate,
}) {
  return (
    <aside className="tasks-sidebar">
      <Link className="tasks-brand" to="/tasks/overview" onClick={onNavigate}>
        <span className="tasks-monogram">K</span>
        <span>
          KCF<span className="tasks-brand-caption">Tasks & Points</span>
        </span>
      </Link>
      <nav aria-label="Task workspace sections">
        <span className="tasks-nav-caption">Member workspace</span>
        {Object.entries(taskPages)
          .filter(
            ([, item]) =>
              (!item.ownerOnly || isOwner) &&
              (!item.assignerOnly || canAssign),
          )
          .map(([name, item]) => {
            const Icon = item.icon;
            const navBadge =
              name === "my-tasks" && actionNeededCount > 0
                ? actionNeededCount
                : name === "reviews" && pendingReviewsCount > 0
                  ? pendingReviewsCount
                  : null;
            return (
              <React.Fragment key={name}>
                {name === "manage" && (
                  <span className="tasks-nav-caption">Coordinator tools</span>
                )}
                {name === "reports" && (
                  <span className="tasks-nav-caption">Leadership</span>
                )}
                <Link
                  to={`/tasks/${name}`}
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
                    else onNavigate?.();
                  }}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                  {navBadge !== null && (
                    <span className="tasks-nav-count">{navBadge}</span>
                  )}
                </Link>
              </React.Fragment>
            );
          })}
      </nav>
      <div className="tasks-account">
        <span className="tasks-avatar" aria-hidden="true">
          {(user.email || user.name || "K")[0].toUpperCase()}
        </span>
        <div>
          <strong>{user.email}</strong>
          <small>
            {user.name || "Member"} · {user.role}
          </small>
        </div>
      </div>
    </aside>
  );
}
