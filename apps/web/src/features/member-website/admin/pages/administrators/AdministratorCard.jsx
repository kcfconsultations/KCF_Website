import { OFFICE_ROLE } from "@kcf/contracts";
import { api } from "../../../../../shared/api/client.js";
import React, { useId } from "react";

import Badge from "../../../components/Badge.jsx";
import { requestConfirm } from "../../../components/confirm.js";
import AdminAvatar from "../../components/AdminAvatar.jsx";

export default function AdministratorCard({ member, user, busy, run }) {
  const roleSelectId = useId();
  const disableId = useId();
  const isOffice = member.role === OFFICE_ROLE;
  return (
    <article className="admin-surface admin-member">
      <div className="admin-panel-heading">
        <div className="admin-member-identity">
          <AdminAvatar value={member.email} />
          <div>
            <h3>{member.email}</h3>
            <small>
              {member.id === user.id ? "Your account" : member.name} ·{" "}
              {isOffice ? "KCF Office" : member.role}
            </small>
          </div>
        </div>
        <Badge status={member.disabled ? "disabled" : "ready"}>
          {isOffice ? "Immutable" : member.disabled ? "Disabled" : "Active"}
        </Badge>
      </div>
      {isOffice ? (
        <p className="admin-muted admin-small">
          Singleton KCF Office account — its role and access state are immutable
          from the API.
        </p>
      ) : (
        <>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const disabled = form.get("disabled") === "on";
              const role = form.get("role");
              const confirmed = await requestConfirm({
                title: disabled
                  ? "Disable administrator access?"
                  : "Update administrator access?",
                message: `Update access for ${member.email}? Their current sessions will be signed out.`,
                confirmLabel: "Update access",
                cancelLabel: "Cancel",
                tone: disabled ? "danger" : "warning",
              });
              if (!confirmed) return;
              void run(
                () =>
                  api("/admin/users/" + member.id, {
                    method: "PATCH",
                    body: JSON.stringify({ role, disabled }),
                  }),
                "Administrator access updated",
              );
            }}
          >
            <fieldset
              className="admin-member-controls"
              disabled={member.id === user.id || busy}
            >
              <label htmlFor={roleSelectId}>
                Role
                <select id={roleSelectId} name="role" defaultValue={member.role}>
                  <option value="member">Member</option>
                  <option value="editor">Editor</option>
                  <option value="owner">Owner</option>
                </select>
              </label>
              <label className="admin-checkbox" htmlFor={disableId}>
                <input
                  id={disableId}
                  name="disabled"
                  type="checkbox"
                  defaultChecked={member.disabled}
                />
                Disable access
              </label>
              <button type="submit">Update access</button>
            </fieldset>
          </form>
          {member.id === user.id && (
            <p className="admin-muted admin-small">
              Your own access cannot be changed here.
            </p>
          )}
        </>
      )}
    </article>
  );
}
