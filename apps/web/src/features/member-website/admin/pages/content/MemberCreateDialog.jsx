import React, { useRef, useState } from "react";
import ModalDialog from "../../../components/ModalDialog.jsx";
import { requestConfirm } from "../../../components/confirm.js";
import { showToast } from "../../../components/toast.js";
import { api } from "../../../../../shared/api/client.js";
import MemberEntryForm from "./MemberEntryForm.jsx";
import { entryDirty, entryChanged } from "./content-sections.js";
import { memberInvitation } from "./member-invitation.js";

export default function MemberCreateDialog({ workspace, isOwner }) {
  const key = workspace.memberModalKey;
  const editor = workspace.editors[key];
  const [sending, setSending] = useState(false);
  const running = useRef(false);
  const { entry } = editor;
  const invitation = memberInvitation(entry.payload);
  const saved = Boolean(entry.id);
  function close() {
    workspace.updateEditors((state) => {
      const next = { ...state };
      delete next[key];
      return next;
    });
    workspace.setMemberModalKey(null);
  }
  async function submit(operation) {
    if (running.current || (operation === "invite" && (!isOwner || invitation.reason))) return;
    running.current = true;
    setSending(true);
    try {
      const result = saved ? entry : await workspace.action(key, "save");
      if (!result) return;
      if (operation === "invite") {
        await api("/admin/invites", {
          method: "POST",
          body: JSON.stringify({ email: invitation.email, role: invitation.role, rejectPending: true }),
        });
        showToast({ type: "success", title: "Invitation queued", message: "Member draft saved and access invitation email queued." });
      }
      close();
    } catch (error) {
      showToast({
        type: "error",
        title: "Invitation was not confirmed",
        message: `The member draft was saved. ${error.message} Retry the invitation or manage access in Team Access.`,
      });
    } finally {
      running.current = false;
      setSending(false);
    }
  }
  return (
    <ModalDialog open wide title={saved ? "Member saved" : "Add member"}
      subtitle="Create a draft profile; publish it separately when ready."
      beforeClose={() => {
        if (running.current) return false;
        if (saved || !entryDirty(editor)) return true;
        return requestConfirm({
          title: "Discard unsaved changes?",
          message: "Discard this member's unsaved changes?",
          confirmLabel: "Discard changes",
          cancelLabel: "Cancel",
          tone: "danger",
        });
      }}
      onClose={close}>
      <MemberEntryForm entry={entry} teams={workspace.rows.filter((row) => row.type === "team" && !row.deleted_at)}
        existingSlugs={new Set(workspace.rows.filter((row) => row.type === "member").map((row) => row.slug))}
        locked={sending || saved} changed={entryChanged(editor)}
        onChange={(next) => workspace.patch(key, { entry: next, error: "" })}
        onAction={(operation) => void submit(operation)}
        actions={<div className="space-y-3">
          {isOwner && <p className="content-help">{invitation.reason || `Invitation: ${invitation.email} — ${invitation.role === "editor" ? "Editor (CMS and task management)" : "Member (Task Workspace)"}`}</p>}
          <div className="admin-actions">
            {saved ? <button type="button" disabled={sending} onClick={close}>Done</button>
              : <button className="admin-primary" type="submit" disabled={sending || !entryChanged(editor)}>Create member</button>}
            {isOwner && <button type={saved ? "button" : "submit"} value="invite"
              disabled={sending || Boolean(invitation.reason) || (!saved && !entryChanged(editor))}
              onClick={saved ? () => void submit("invite") : undefined}>
              {saved ? "Retry access invitation" : "Create member and send access invitation"}
            </button>}
          </div>
        </div>} />
    </ModalDialog>
  );
}
