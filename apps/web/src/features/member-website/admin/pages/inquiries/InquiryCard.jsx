import { api } from "../../../../../shared/api/client.js";
import React from "react";
import { Mail } from "lucide-react";
import Badge from "../../../components/Badge.jsx";
import Button from "../../../components/Button.jsx";
import RedirectLink from "../../../components/RedirectLink.jsx";
import { requestConfirm } from "../../../components/confirm.js";
import AdminAvatar from "../../components/AdminAvatar.jsx";
import { dateTime, readable } from "../../lib/format.js";

export default function InquiryCard({ item, isOwner, busy, run }) {
  return (
    <article
      className={`admin-inquiry ${item.status === "new" ? "is-new" : ""}`}
    >
      <div className="admin-inquiry-heading">
        <AdminAvatar value={item.name} />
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
        <RedirectLink
          className="admin-text-action"
          href={"mailto:" + item.email}
          variant="accent"
          arrow="external"
          iconSize={14}
          leadingIcon={<Mail size={15} aria-hidden="true" />}
        >
          Reply by email
        </RedirectLink>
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
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              const confirmed = await requestConfirm({
                title: "Delete inquiry?",
                message: `Permanently delete the inquiry from ${item.name}? This cannot be undone.`,
                confirmLabel: "Delete inquiry",
                cancelLabel: "Cancel",
                tone: "danger",
              });
              if (confirmed)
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
          </Button>
        )}
      </div>
    </article>
  );
}
