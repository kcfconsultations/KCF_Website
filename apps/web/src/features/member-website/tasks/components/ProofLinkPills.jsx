import React from "react";
import RedirectLink from "../../components/RedirectLink.jsx";

export default function ProofLinkPills({ links, iconSize = 12 }) {
  const safeLinks = Array.isArray(links) ? links : [];
  if (safeLinks.length === 0) return null;

  return (
    <ul className="tasks-link-pills">
      {safeLinks.map((lnk, idx) => (
        <li key={`${lnk.url}-${idx}`}>
          <RedirectLink
            href={lnk.url}
            variant="pill"
            external
            iconSize={iconSize}
          >
            {lnk.label}
          </RedirectLink>
        </li>
      ))}
    </ul>
  );
}
