import React from "react";

export default function LedgerItem({ title, meta, note, children, trailing }) {
  return (
    <li className="tasks-ledger-item">
      <div>
        <strong>{title}</strong>
        {meta && <small className="tasks-muted">{meta}</small>}
        {note && <p className="tasks-ledger-note">{note}</p>}
        {children}
      </div>
      {trailing}
    </li>
  );
}
