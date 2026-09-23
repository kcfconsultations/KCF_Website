import React from "react";

import Badge from "./Badge.jsx";

export default function AdminPageHeading({ page, isOwner }) {
  return (
    <div className="admin-page-heading">
      <div>
        <p className="admin-eyebrow">
          {page?.ownerOnly ? "ADMINISTRATION" : "WORKSPACE"}
        </p>
        <h1>{page?.label || "Page not found"}</h1>
        <p>{page?.description || "This workspace page does not exist."}</p>
      </div>
      <Badge status="neutral">
        {isOwner ? "Owner workspace" : "Editor workspace"}
      </Badge>
    </div>
  );
}
