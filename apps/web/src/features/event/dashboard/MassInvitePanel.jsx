import React, { useId, useState } from "react";
import { Send } from "lucide-react";
import { EVENT_FIELD_LIMITS } from "@kcf/contracts";

const CONFIRM_WORD = "INVITE";

export default function MassInvitePanel({
  uninvitedNominatedCount,
  inviteSubject,
  onInviteSubjectChange,
  inviteMessage,
  onInviteMessageChange,
  sendingInvites,
  onCancel,
  onSubmit,
}) {
  const confirmId = useId();
  const [confirmText, setConfirmText] = useState("");
  const isConfirmed = confirmText.trim() === CONFIRM_WORD;

  function handleFormSubmit(e) {
    e.preventDefault();
    if (!isConfirmed || sendingInvites || uninvitedNominatedCount === 0) return;
    onSubmit(e);
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="space-y-4 rounded-2xl border border-red-500/35 bg-[var(--ev-dash-surface)] p-5"
    >
      <div>
        <h3 className="ev-heading-font text-lg font-medium text-[var(--ev-dash-ink)]">
          Send Mass Invite
        </h3>
        <span className="mt-1 block text-xs text-[var(--ev-dash-muted)]">
          Sends selection emails to{" "}
          <strong className="text-[var(--ev-dash-ink)]">
            {uninvitedNominatedCount}
          </strong>{" "}
          nominated student(s). Already invited students are skipped.
        </span>
      </div>

      <div>
        <label
          htmlFor="mass-invite-subject"
          className="mb-1.5 block text-xs font-medium text-[#cbd5e1]"
        >
          Email Subject *
        </label>
        <input
          id="mass-invite-subject"
          type="text"
          required
          minLength={EVENT_FIELD_LIMITS.inviteSubjectMin}
          maxLength={EVENT_FIELD_LIMITS.inviteSubjectMax}
          value={inviteSubject}
          onChange={(e) => onInviteSubjectChange(e.target.value)}
          className="ev-field-input"
        />
      </div>

      <div>
        <label
          htmlFor="mass-invite-message"
          className="mb-1.5 block text-xs font-medium text-[#cbd5e1]"
        >
          Selection Email Message *
        </label>
        <textarea
          id="mass-invite-message"
          rows={4}
          required
          minLength={EVENT_FIELD_LIMITS.inviteMessageMin}
          maxLength={EVENT_FIELD_LIMITS.inviteMessageMax}
          value={inviteMessage}
          onChange={(e) => onInviteMessageChange(e.target.value)}
          className="ev-field-input"
        />
      </div>

      {/* Typed Confirmation Blocker */}
      <div>
        <label
          htmlFor={confirmId}
          className="block text-xs text-[var(--ev-dash-muted)]"
        >
          Type{" "}
          <strong className="ev-mono rounded border border-red-500/35 bg-red-600/15 px-1.5 py-0.5 text-[#fca5a5]">
            {CONFIRM_WORD}
          </strong>{" "}
          to confirm.
        </label>
        <input
          id={confirmId}
          type="text"
          maxLength={16}
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder={`Type ${CONFIRM_WORD}`}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="characters"
          spellCheck={false}
          disabled={sendingInvites}
          className="ev-field-input ev-mono mt-2"
        />
      </div>

      <div className="flex justify-end gap-2.5 border-t border-white/[0.08] pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="ev-btn-glass cursor-pointer rounded-xl px-4 py-2 text-xs"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!isConfirmed || sendingInvites || uninvitedNominatedCount === 0}
          data-part="confirm-mass-invite"
          className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {sendingInvites
              ? "Sending..."
              : `Send Invite (${uninvitedNominatedCount})`}
          </span>
        </button>
      </div>
    </form>
  );
}
