import React from "react";
import { Plus, Trash2, PhoneCall } from "lucide-react";

export default function FooterSettingsForm({
  value = {
    footerContacts: [],
  },
  onChange,
  locked = false,
}) {
  const contacts = Array.isArray(value.footerContacts)
    ? value.footerContacts
    : [];

  const updateContact = (index, field, val) => {
    const next = contacts.map((item, i) =>
      i === index ? { ...item, [field]: val } : item,
    );
    onChange({ ...value, footerContacts: next });
  };

  const addContact = () => {
    onChange({
      ...value,
      footerContacts: [...contacts, { label: "Contact", text: "", url: "" }],
    });
  };

  const removeContact = (index) => {
    onChange({
      ...value,
      footerContacts: contacts.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-6 pt-1">
      {/* Official Footer Contacts & Action Links */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PhoneCall className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Footer Contact Rows
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            {contacts.length} {contacts.length === 1 ? "Row" : "Rows"}
          </span>
        </div>

        <p className="text-xs text-[var(--member-muted)]">
          Manage dynamic contact rows, links, and operational channels displayed
          in the website footer. Legal identity, branding, and accreditation
          notices are statically fixed.
        </p>

        {contacts.length === 0 ? (
          <div className="py-6 text-center border border-dashed border-[var(--member-line)] rounded-lg space-y-2">
            <p className="text-xs font-mono text-[var(--member-muted)]">
              No specific footer contact links defined.
            </p>
            <button
              type="button"
              disabled={locked}
              onClick={addContact}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-md bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Contact Row
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {contacts.map((contact, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg border border-[var(--member-line)] bg-[var(--member-surface-elevated)] space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <label className="sm:col-span-3 space-y-1 block">
                    <span className="text-[11px] font-mono font-medium text-[var(--member-muted)] uppercase tracking-wider">
                      Label
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. Email"
                      value={contact.label || ""}
                      disabled={locked}
                      onChange={(e) =>
                        updateContact(idx, "label", e.target.value)
                      }
                      className="w-full text-xs font-medium bg-[var(--member-surface)] border border-[var(--member-line)] rounded-md px-2.5 py-1.5 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                    />
                  </label>

                  <label className="sm:col-span-4 space-y-1 block">
                    <span className="text-[11px] font-mono font-medium text-[var(--member-muted)] uppercase tracking-wider">
                      Display Text
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. kcf.consultations@gmail.com"
                      value={contact.text || ""}
                      disabled={locked}
                      onChange={(e) =>
                        updateContact(idx, "text", e.target.value)
                      }
                      className="w-full text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded-md px-2.5 py-1.5 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                    />
                  </label>

                  <label className="sm:col-span-4 space-y-1 block">
                    <span className="text-[11px] font-mono font-medium text-[var(--member-muted)] uppercase tracking-wider">
                      Target Link / URL (Optional)
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. /connect or mailto:..."
                      value={contact.url || ""}
                      disabled={locked}
                      onChange={(e) =>
                        updateContact(idx, "url", e.target.value)
                      }
                      className="w-full text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded-md px-2.5 py-1.5 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                    />
                  </label>

                  <div className="sm:col-span-1 flex justify-end sm:pt-4">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => removeContact(idx)}
                      title="Remove contact row"
                      className="p-1.5 rounded text-[var(--member-muted)] hover:text-red-500 hover:bg-[var(--member-surface)] transition-colors disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-[var(--member-line)] flex justify-end">
          <button
            type="button"
            disabled={locked}
            onClick={addContact}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Contact Row
          </button>
        </div>
      </div>
    </div>
  );
}
