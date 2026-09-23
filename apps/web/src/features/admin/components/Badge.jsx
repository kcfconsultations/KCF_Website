import React from "react";

export default function Badge({ children, status = "" }) {
  return <span className={`admin-badge badge-${status}`}>{children}</span>;
}
