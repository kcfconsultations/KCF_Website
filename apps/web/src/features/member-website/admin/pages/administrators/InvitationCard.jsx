import { api } from "../../../../../shared/api/client.js";
import React from "react";

import Badge from "../../../components/Badge.jsx";
import { requestConfirm } from "../../../components/confirm.js";
import { dateTime, readable } from "../../lib/format.js";

export default function InvitationCard({ invitation, busy, run }) {
  const state = invitation.accepted_at
    ? "accepted"
    : new Date(invitation.expires_at) <= new Date()
      ? "expired"
      : "pending";

  return (
    <article className="admin-surface admin-invitation">
      <div>
        <h3>{invitation.email}</h3>
        <p className="admin-muted">
          {readable(invitation.role)} · Expires{" "}
          {dateTime(invitation.expires_at)}
        </p>
      </div>
      <Badge status={state}>{readable(state)}</Badge>
      {!invitation.accepted_at && (
        <button
          disabled={busy}
          onClick={async () => {
            const confirmed = await requestConfirm({
              title: "Revoke invitation?",
              message: `Revoke the invitation for ${invitation.email}?`,
              confirmLabel: "Revoke invitation",
              cancelLabel: "Cancel",
              tone: "danger",
            });
            if (confirmed)
              void run(
                () =>
                  api("/admin/invites/" + invitation.id, {
                    method: "DELETE",
                  }),
                "Invitation revoked",
              );
          }}
        >
          Revoke invitation
        </button>
      )}
    </article>
  );
}
