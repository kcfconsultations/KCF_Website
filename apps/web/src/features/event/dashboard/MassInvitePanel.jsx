import React from "react";
import { Send } from "lucide-react";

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
  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-red-500/35 bg-[var(--ev-dash-surface)] p-6"
    >
      <h3 className="ev-heading-font text-lg font-medium text-[var(--ev-dash-ink)]">
        Send Selection Emails to Nominated Students
      </h3>
      <p className="text-sm text-[var(--ev-dash-muted)]">
        Queues idempotent selection emails via KCF&apos;s Gmail outbox for{" "}
        <strong className="text-[var(--ev-dash-ink)]">
          {uninvitedNominatedCount}
        </strong>{" "}
        uninvited nominated student(s). Already-invited students are
        automatically skipped.
      </p>

      <div>
        <label
          htmlFor="mass-invite-subject"
          className="mb-1 block text-xs font-medium text-[#cbd5e1]"
        >
          Email Subject *
        </label>
        <input
          id="mass-invite-subject"
          type="text"
          required
          minLength={3}
          value={inviteSubject}
          onChange={(e) => onInviteSubjectChange(e.target.value)}
          className="ev-field-input"
        />
      </div>

      <div>
        <label
          htmlFor="mass-invite-message"
          className="mb-1 block text-xs font-medium text-[#cbd5e1]"
        >
          Selection Email Message *
        </label>
        <textarea
          id="mass-invite-message"
          rows={5}
          required
          minLength={10}
          value={inviteMessage}
          onChange={(e) => onInviteMessageChange(e.target.value)}
          className="ev-field-input"
        />
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="ev-btn-glass cursor-pointer rounded-full px-4 py-2 text-sm"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={sendingInvites || uninvitedNominatedCount === 0}
          className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2 text-sm disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>
            {sendingInvites
              ? "Queueing..."
              : `Queue ${uninvitedNominatedCount} Selection Email(s)`}
          </span>
        </button>
      </div>
    </form>
  );
}
