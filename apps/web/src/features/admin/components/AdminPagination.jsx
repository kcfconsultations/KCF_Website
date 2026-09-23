import React from "react";

export default function AdminPagination({ data, offset, busy, onChange }) {
  return (
    <div className="admin-pagination">
      <span>
        Page {Math.floor(offset / 100) + 1} · {data?.length || 0} records loaded
      </span>
      <div className="admin-actions">
        <button
          disabled={busy || offset === 0}
          onClick={() => onChange((n) => Math.max(0, n - 100))}
        >
          Previous page
        </button>
        <button
          disabled={busy || !Array.isArray(data) || data.length < 100}
          onClick={() => onChange((n) => n + 100)}
        >
          Next page
        </button>
      </div>
    </div>
  );
}
