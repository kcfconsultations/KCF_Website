import { api } from "../../../../../shared/api/client.js";
import React, { useId, useState } from "react";
import { CheckSquare, Mail, ShieldCheck, Users } from "lucide-react";
import Button from "../../../components/Button.jsx";
import PanelHeading from "../../../components/PanelHeading.jsx";

export default function InvitationForm({ busy, run }) {
  const [bulkOpen, setBulkOpen] = useState(false);
  const emailId = useId();
  const roleId = useId();
  const bulkEmailsId = useId();
  const bulkRoleId = useId();
  const bulkHintId = useId();

  return (
    <section
      className="admin-surface admin-invite-panel"
      aria-label="Invite a collaborator"
    >
      <PanelHeading
        title="Invite a collaborator"
        description="Restricted to official @kiit.ac.in Google accounts."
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
          <label htmlFor={emailId}>
            KIIT Google email
            <input
              id={emailId}
              type="email"
              name="email"
              required
              placeholder="member@kiit.ac.in"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </label>
          <label htmlFor={roleId}>
            Role
            <select id={roleId} name="role" defaultValue="editor">
              <option value="editor">Editor</option>
              <option value="member">Member (Task Workspace)</option>
              <option value="owner">Owner</option>
            </select>
          </label>
          <Button type="submit" variant="primary">
            <Mail size={16} aria-hidden="true" />
            Send access invitation
          </Button>
        </fieldset>
      </form>

      <div className="admin-bulk-invite">
        <button
          type="button"
          className="admin-bulk-toggle"
          aria-expanded={bulkOpen}
          aria-controls="admin-bulk-invite-panel"
          onClick={() => setBulkOpen((prev) => !prev)}
        >
          {bulkOpen ? "Hide bulk cohort invite" : "Bulk invite members"}
        </button>
        {bulkOpen && (
          <form
            id="admin-bulk-invite-panel"
            className="admin-bulk-form"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const raw = String(
                new FormData(form).get("emails") || "",
              ).trim();
              const role = String(new FormData(form).get("bulkRole") || "member");
              const emails = raw
                .split(/[\s,;]+/)
                .map((item) => item.trim().toLowerCase())
                .filter(Boolean);
              void run(async () => {
                const res = await api("/admin/invites/bulk", {
                  method: "POST",
                  body: JSON.stringify({ emails, role }),
                });
                form.reset();
                setBulkOpen(false);
                return res;
              }, "Bulk invitations created and emails queued");
            }}
          >
            <fieldset disabled={busy}>
              <label htmlFor={bulkEmailsId}>Cohort KIIT Google emails</label>
              <span id={bulkHintId} className="admin-field-hint">
                Paste up to 100 @kiit.ac.in emails separated by commas, spaces, or newlines.
              </span>
              <textarea
                id={bulkEmailsId}
                name="emails"
                rows={4}
                required
                aria-describedby={bulkHintId}
                placeholder="member1@kiit.ac.in&#10;member2@kiit.ac.in"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
              />
              <label htmlFor={bulkRoleId}>
                Cohort role
                <select id={bulkRoleId} name="bulkRole" defaultValue="member">
                  <option value="member">Member (Task Workspace)</option>
                  <option value="editor">Editor</option>
                </select>
              </label>
              <Button type="submit" variant="primary">
                <Mail size={16} aria-hidden="true" />
                Queue bulk invitations
              </Button>
            </fieldset>
          </form>
        )}
      </div>

      <div className="admin-role-guide">
        <div>
          <CheckSquare size={17} aria-hidden="true" />
          <p>
            <strong>Member</strong>Access the Task Workspace to receive tasks,
            submit deliverables, and track personal points.
          </p>
        </div>
        <div>
          <Users size={17} aria-hidden="true" />
          <p>
            <strong>Editor</strong>Manage CMS content, images, inquiries, and
            assign/evaluate own tasks.
          </p>
        </div>
        <div>
          <ShieldCheck size={17} aria-hidden="true" />
          <p>
            <strong>Owner</strong>Full CMS &amp; Task access, including monthly
            performance reports, point adjustments, and team access.
          </p>
        </div>
      </div>
    </section>
  );
}
