import React from "react";
import { Layers, AlignLeft, Hash } from "lucide-react";

export default function TeamEntryForm({
  entry,
  locked = false,
  changed = false,
  onChange,
  onAction,
}) {
  const payload = entry.payload || {};

  const updateField = (field, val) => {
    onChange({
      ...entry,
      payload: { ...payload, [field]: val },
    });
  };

  const handleNameChange = (name) => {
    const nextPayload = { ...payload, name };
    let nextSlug = entry.slug;
    if (!entry.id) {
      nextSlug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    }
    onChange({
      ...entry,
      slug: nextSlug,
      payload: nextPayload,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (locked || !changed) return;
    onAction("save");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pt-1">
      {/* 1. Practice Wing Identity */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Practice Wing Identity
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            Used across team rosters and member badges
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Practice Wing / Team Name
            </span>
            <input
              type="text"
              placeholder="e.g. Quantitative Finance & Risk"
              value={payload.name || ""}
              disabled={locked}
              onChange={(e) => handleNameChange(e.target.value)}
              className="w-full text-xs font-semibold bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              System Identifier / Slug
            </span>
            <input
              type="text"
              placeholder="e.g. quant-finance"
              value={entry.slug || ""}
              disabled={locked}
              onChange={(e) => onChange({ ...entry, slug: e.target.value })}
              className="w-full text-xs font-mono bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="md:col-span-2 space-y-1 block">
            <div className="flex items-center gap-1.5 mb-1">
              <AlignLeft className="w-3.5 h-3.5 text-[var(--member-muted)]" />
              <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
                Mandate & Focus Description
              </span>
            </div>
            <textarea
              rows={3}
              placeholder="e.g. Institutional mentorship, financial modeling, portfolio risk analytics, and consulting ethics."
              value={payload.description || ""}
              disabled={locked}
              onChange={(e) => updateField("description", e.target.value)}
              className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg p-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none resize-y"
            />
          </label>
        </div>
      </div>

      {/* 2. Display Order & Publication Toggle */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Organization & Sorting
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            Controls presentation order on the public website
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Display Sequence (Lower numbers appear first)
            </span>
            <input
              type="number"
              placeholder="0"
              value={entry.order ?? 0}
              disabled={locked}
              onChange={(e) =>
                onChange({ ...entry, order: Number(e.target.value) || 0 })
              }
              className="w-full text-xs font-mono bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <div className="pt-2 sm:pt-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <label
                className="relative inline-flex items-center cursor-pointer"
                aria-label="Active in Roster"
              >
                <input
                  type="checkbox"
                  checked={Boolean(entry.enabled ?? true)}
                  disabled={locked}
                  onChange={(e) =>
                    onChange({ ...entry, enabled: e.target.checked })
                  }
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-[var(--member-line-strong)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--member-accent)]" />
              </label>
              <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
                Active in Roster
              </span>
            </div>
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                (entry.enabled ?? true)
                  ? "bg-[var(--member-tint)] text-[var(--member-accent)] border-[var(--member-accent-border)]"
                  : "bg-[var(--member-surface-elevated)] text-[var(--member-muted)] border-[var(--member-line)]"
              }`}
            >
              {(entry.enabled ?? true) ? "ACTIVE WING" : "HIDDEN"}
            </span>
          </div>
        </div>
      </div>

      {/* Save Draft Action Button */}
      <div className="flex justify-end pt-2">
        <button
          className="admin-primary inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[var(--member-accent)] hover:opacity-90 disabled:opacity-40 transition-opacity"
          type="submit"
          disabled={locked || !changed}
        >
          Save draft
        </button>
      </div>
    </form>
  );
}
