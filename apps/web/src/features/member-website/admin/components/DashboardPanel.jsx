import React from "react";
import RedirectLink from "../../components/RedirectLink.jsx";

export default function DashboardPanel({
  headingId,
  title,
  headerAction,
  caption,
  footerLink,
  children,
}) {
  return (
    <section className="dashboard-panel" aria-labelledby={headingId}>
      {headerAction ? (
        <div className="dashboard-panel-heading">
          <h2 id={headingId}>{title}</h2>
          {headerAction}
        </div>
      ) : (
        <h2 id={headingId}>{title}</h2>
      )}
      {caption && <p className="dashboard-caption">{caption}</p>}
      {children}
      {footerLink && (
        <RedirectLink
          className="dashboard-text-link"
          to={footerLink.to}
          variant="accent"
        >
          {footerLink.label}
        </RedirectLink>
      )}
    </section>
  );
}
