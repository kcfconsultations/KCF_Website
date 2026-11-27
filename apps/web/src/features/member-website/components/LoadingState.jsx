import React from "react";

export default function LoadingState({
  children = "Loading workspace…",
  className = "",
}) {
  return (
    <div className={`member-loading ${className}`.trim()}>
      <span className="member-loading-dot" aria-hidden="true" />
      {children}
    </div>
  );
}
