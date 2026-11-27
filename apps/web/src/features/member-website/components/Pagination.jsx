import React from "react";

export default function Pagination({
  offset,
  count,
  busy,
  onChange,
  limit = 50,
}) {
  if (offset === 0 && count < limit) return null;
  const start = count ? offset + 1 : 0;
  const end = offset + count;
  return (
    <nav className="member-pagination" aria-label="Pagination">
      <span>{count ? `Showing ${start}–${end}` : "No more records"}</span>
      <div className="member-actions">
        <button
          disabled={busy || offset === 0}
          onClick={() => onChange(Math.max(0, offset - limit))}
        >
          Previous
        </button>
        <button
          disabled={busy || count < limit}
          onClick={() => onChange(offset + limit)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}
