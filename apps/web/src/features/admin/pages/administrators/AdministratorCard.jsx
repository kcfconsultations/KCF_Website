import { api } from "../../../../shared/api/client.js";
import React from "react";

import Badge from "../../components/Badge.jsx";

export default function AdministratorCard({ member, user, busy, run }) {
  return (
    <article className="admin-surface admin-member">
      <div className="admin-panel-heading">
        <div className="admin-member-identity">
          <span className="admin-avatar" aria-hidden="true">
            {member.email[0]?.toUpperCase()}
          </span>
          <div>
            <h3>{member.email}</h3>
            <small>
              {member.id === user.id ? "Your account" : member.name}
            </small>
          </div>
        </div>
        <Badge status={member.disabled ? "disabled" : "ready"}>
          {member.disabled ? "Disabled" : "Active"}
        </Badge>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const disabled = form.get("disabled") === "on";
          const role = form.get("role");
          if (
            !window.confirm(
              `Update access for ${member.email}? Their current sessions will be signed out.`,
            )
          )
            return;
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
          <label>
            Role
            <select name="role" defaultValue={member.role}>
              <option value="editor">Editor</option>
              <option value="owner">Owner</option>
            </select>
          </label>
          <label className="admin-checkbox">
            <input
              name="disabled"
              type="checkbox"
              defaultChecked={member.disabled}
            />
            Disable access
          </label>
          <button>Update access</button>
        </fieldset>
      </form>
      {member.id === user.id && (
        <p className="admin-muted admin-small">
          Your own access cannot be changed here.
        </p>
      )}
    </article>
  );
}
