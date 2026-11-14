import React, { useState } from "react";
import { Tags, Plus, X } from "lucide-react";
export default function CaseTagsField({ tags, locked, updateField }) {
  const [newTag, setNewTag] = useState("");
  const addTag = () => {
    const trimmed = newTag.trim();
    if (!trimmed || tags.includes(trimmed)) return;
    updateField("tags", [...tags, trimmed]);
    setNewTag("");
  };

  const removeTag = (t) => {
    updateField(
      "tags",
      tags.filter((tag) => tag !== t),
    );
  };

  return (
    <>
      {/* 2. Focus Tags & Practice Disciplines */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tags className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Functional Tags & Strategic Domains
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            {tags.length} {tags.length === 1 ? "Tag" : "Tags"}
          </span>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 min-h-[42px] p-2.5 rounded-lg border border-[var(--member-line)] bg-[var(--member-surface-elevated)] items-center">
            {tags.length === 0 ? (
              <span className="text-xs font-mono text-[var(--member-muted)] px-1">
                No tags added yet.
              </span>
            ) : (
              tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--member-surface)] border border-[var(--member-line)] text-xs font-mono font-medium text-[var(--member-ink)] shadow-2xs group"
                >
                  {tag}
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => removeTag(tag)}
                    className="text-[var(--member-muted)] group-hover:text-red-500 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))
            )}
          </div>

          <div className="flex items-center gap-2 max-w-sm">
            <input
              type="text"
              placeholder="e.g. Pricing Architecture, GTM Strategy"
              aria-label="Add focus tag"
              value={newTag}
              disabled={locked}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                }
              }}
              className="text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none flex-1"
            />
            <button
              type="button"
              disabled={locked || !newTag.trim()}
              onClick={addTag}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-mono font-medium rounded-lg bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] disabled:opacity-40 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Tag
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
