import React from "react";

export default function AdminAvatar({ value }) {
  const initial = String(value || "?").trim()[0]?.toUpperCase() || "?";
  return (
    <span className="admin-avatar" aria-hidden="true">
      {initial}
    </span>
  );
}
