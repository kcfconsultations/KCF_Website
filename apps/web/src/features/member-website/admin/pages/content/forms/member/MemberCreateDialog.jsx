import useMemberCreation from "../../hooks/useMemberCreation.js";
import React from "react";
import ModalDialog from "../../../../../components/ModalDialog.jsx";
import { requestConfirm } from "../../../../../components/confirm.js";
import MemberEntryForm from "./MemberEntryForm.jsx";

import { entryDirty, entryChanged } from "../../../../lib/editor-state.js";

export default function MemberCreateDialog({ workspace, isOwner }) {
  const {
    key,
    editor,
    entry,
    invitation,
    saved,
    sending,
    running,
    close,
    submit,
  } = useMemberCreation(workspace, isOwner);

  return (
    <ModalDialog
      open
      wide
      title={saved ? "Member saved" : "Add member"}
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
      onClose={close}
    >
      <MemberEntryForm
        entry={entry}
        teams={workspace.rows.filter(
          (row) => row.type === "team" && !row.deleted_at,
        )}
        existingSlugs={
          new Set(
            workspace.rows
              .filter((row) => row.type === "member")
              .map((row) => row.slug),
          )
        }
        locked={sending || saved}
        changed={entryChanged(editor)}
        onChange={(next) => workspace.patch(key, { entry: next, error: "" })}
        onAction={(operation) => void submit(operation)}
        actions={
          <div className="space-y-3">
            {isOwner && (
              <p className="content-help">
                {invitation.reason ||
                  `Invitation: ${invitation.email} — ${invitation.role === "editor" ? "Editor (CMS and task management)" : "Member (Task Workspace)"}`}
              </p>
            )}
            <div className="admin-actions">
              {saved ? (
                <button type="button" disabled={sending} onClick={close}>
                  Done
                </button>
              ) : (
                <button
                  className="admin-primary"
                  type="submit"
                  disabled={sending || !entryChanged(editor)}
                >
                  Create member
                </button>
              )}
              {isOwner && (
                <button
                  type={saved ? "button" : "submit"}
                  value="invite"
                  disabled={
                    sending ||
                    Boolean(invitation.reason) ||
                    (!saved && !entryChanged(editor))
                  }
                  onClick={saved ? () => void submit("invite") : undefined}
                >
                  {saved
                    ? "Retry access invitation"
                    : "Create member and send access invitation"}
                </button>
              )}
            </div>
          </div>
        }
      />
    </ModalDialog>
  );
}
