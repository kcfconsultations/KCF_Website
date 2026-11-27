import React from "react";
import { Link } from "react-router-dom";

export default function MemberSidebar({
  brandCaption,
  homeTo,
  navLabel,
  groups,
  activeKey,
  onNavigate,
  user,
  accountPrimary,
  accountSecondary,
}) {
  const initial = (user.email?.[0] || user.name?.[0] || "K").toUpperCase();

  return (
    <aside className="member-sidebar">
      <Link className="member-brand" to={homeTo} onClick={onNavigate}>
        <span className="member-monogram" aria-hidden="true">
          <img src="/kcf-logo.png" alt="" />
        </span>
        <span>
          KCF
          <small className="member-brand-caption">{brandCaption}</small>
        </span>
      </Link>

      <nav aria-label={navLabel}>
        {groups.map((group) => {
          if (!group.items.length) return null;
          return (
            <React.Fragment key={group.caption}>
              <span className="member-nav-caption">{group.caption}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                const badgeCount = item.count ?? item.badge ?? 0;
                return (
                  <Link
                    key={item.key}
                    to={item.to}
                    aria-current={activeKey === item.key ? "page" : undefined}
                    onClick={(event) => {
                      if (
                        event.ctrlKey ||
                        event.metaKey ||
                        event.shiftKey ||
                        event.altKey
                      )
                        return;
                      if (item.key === activeKey) event.preventDefault();
                      else onNavigate?.();
                    }}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{item.label}</span>
                    {badgeCount > 0 && (
                      <span className="member-nav-count">{badgeCount}</span>
                    )}
                  </Link>
                );
              })}
            </React.Fragment>
          );
        })}
      </nav>

      <div className="member-account">
        <span className="member-avatar" aria-hidden="true">
          {initial}
        </span>
        <div>
          <strong>{accountPrimary || user.name || user.email}</strong>
          <small>{accountSecondary || user.role}</small>
        </div>
      </div>
    </aside>
  );
}
