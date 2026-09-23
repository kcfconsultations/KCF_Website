import React from "react";

import { Badge } from "../components/AdminUI.jsx";

export default function AdminPageHeading({ page, owners }) {
  return (
    <div className="admin-page-heading">
      <div>
        <p className="admin-eyebrow">
          {page?.owner ? "ADMINISTRATION" : "WORKSPACE"}
        </p>
        <h1>{page?.label || "Page not found"}</h1>
        <p>{page?.description || "This workspace page does not exist."}</p>
      </div>
      <Badge status="neutral">
        {owners ? "Owner workspace" : "Editor workspace"}
      </Badge>
    </div>
  );
}
