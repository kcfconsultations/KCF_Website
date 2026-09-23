import { api } from "../../../../shared/api/client.js";
import React from "react";
import { Mail, ArrowUpRight } from "lucide-react";
import Badge from "../../components/Badge.jsx";
import { dateTime, readable } from "../../lib/format.js";

export default function InquiryCard({ item, isOwner, busy, run }) {
  return (
    <article
      className={`admin-inquiry ${item.status === "new" ? "is-new" : ""}`}
    >
      <div className="admin-inquiry-heading">
        <span className="admin-avatar" aria-hidden="true">
          {item.name[0]?.toUpperCase()}
        </span>
        <div>
          <h2>{item.name}</h2>
          <a href={"mailto:" + item.email}>{item.email}</a>
        </div>
        <Badge status={item.status}>{readable(item.status)}</Badge>
      </div>
      <div className="admin-inquiry-meta">
        <span>
          {readable(item.audience)}
          {item.organization ? " · " + item.organization : ""}
        </span>
        <time dateTime={item.created_at}>{dateTime(item.created_at)}</time>
      </div>
      <p className="admin-message">{item.message}</p>
      <div className="admin-inquiry-footer">
        <a className="admin-text-action" href={"mailto:" + item.email}>
          <Mail size={15} aria-hidden="true" />
          Reply by email
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
        <label>
          Status
          <select
            aria-label="Status"
            value={item.status}
            disabled={busy}
            onChange={(e) =>
              void run(
                () =>
                  api("/admin/inquiries/" + item.id, {
                    method: "PATCH",
                    body: JSON.stringify({ status: e.target.value }),
                  }),
                "Inquiry status updated",
              )
            }
          >
            {["new", "read", "archived"].map((value) => (
              <option key={value} value={value}>
                {readable(value)}
              </option>
            ))}
          </select>
        </label>
        {isOwner && (
          <button
            className="admin-danger"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  `Permanently delete the inquiry from ${item.name}? This cannot be undone.`,
                )
              )
                void run(
                  () =>
                    api("/admin/inquiries/" + item.id, {
                      method: "DELETE",
                    }),
                  "Inquiry deleted",
                );
            }}
          >
            Delete inquiry
          </button>
        )}
      </div>
    </article>
  );
}
