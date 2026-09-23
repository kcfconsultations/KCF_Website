import { api } from "../../../shared/api/client.js";
import React from "react";
import { Mail, ShieldCheck, Users } from "lucide-react";
import { PanelHeading } from "../components/AdminUI.jsx";

export default function InvitationForm({ busy, run }) {
  return (
    <section
      className="admin-surface admin-invite-panel"
      aria-label="Invite a collaborator"
    >
      <PanelHeading
        title="Invite a collaborator"
        description="Access is linked to their Google account."
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          void run(async () => {
            await api("/admin/invites", {
              method: "POST",
              body: JSON.stringify(Object.fromEntries(new FormData(form))),
            });
            form.reset();
          }, "Invitation created and email queued");
        }}
      >
        <fieldset disabled={busy}>
          <label>
            Google email
            <input
              type="email"
              name="email"
              required
              placeholder="colleague@example.com"
              autoComplete="email"
            />
          </label>
          <label>
            Role
            <select name="role">
              <option value="editor">Editor</option>
              <option value="owner">Owner</option>
            </select>
          </label>
          <button className="admin-primary">
            <Mail size={16} aria-hidden="true" />
            Invite administrator
          </button>
        </fieldset>
      </form>
      <div className="admin-role-guide">
        <div>
          <Users size={17} aria-hidden="true" />
          <p>
            <strong>Editor</strong>Manage collection content, images, and
            inquiries.
          </p>
        </div>
        <div>
          <ShieldCheck size={17} aria-hidden="true" />
          <p>
            <strong>Owner</strong>Full access, including site settings, team
            access, deletion, and system activity.
          </p>
        </div>
      </div>
    </section>
  );
}
