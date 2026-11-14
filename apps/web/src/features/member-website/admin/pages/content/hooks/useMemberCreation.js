import { inviteMember } from "../content-api.js";
import { useRef, useState } from "react";
import { showToast } from "../../../../components/toast.js";
import { memberInvitation } from "../forms/member/member-invitation.js";
export default function useMemberCreation(workspace, isOwner) {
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
    if (
      running.current ||
      (operation === "invite" && (!isOwner || invitation.reason))
    )
      return;
    running.current = true;
    setSending(true);
    try {
      const result = saved ? entry : await workspace.action(key, "save");
      if (!result) return;
      if (operation === "invite") {
        await inviteMember(invitation.email, invitation.role);
        showToast({
          type: "success",
          title: "Invitation queued",
          message: "Member draft saved and access invitation email queued.",
        });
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
  return {
    key,
    editor,
    entry,
    invitation,
    saved,
    sending,
    running,
    close,
    submit,
  };
}
