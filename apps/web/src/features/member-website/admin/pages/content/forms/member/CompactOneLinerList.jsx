import React from "react";
import { X, ArrowUp, ArrowDown, Plus } from "lucide-react";
export default function CompactOneLinerList({
  label,
  items = [],
  placeholder = "",
  onChange,
  disabled,
}) {
  const updateItem = (index, value) => {
    const next = [...items];
    next[index] = value;
    onChange(next);
  };

  const removeItem = (index) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const moveItem = (from, to) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  const addItem = () => {
    onChange([...items, ""]);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-[var(--member-ink)] font-mono">
          {label} ({items.length})
        </label>
        <span className="text-[11px] text-[var(--member-muted)] font-mono">
          1 line per item
        </span>
      </div>

      <div className="space-y-1.5">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="flex items-center gap-1.5 p-1 rounded-lg bg-[var(--member-surface-elevated)] border border-[var(--member-line)] hover:border-[var(--member-line-strong)] transition-colors"
          >
            {/* Move up / down buttons */}
            <div className="flex items-center gap-0.5 shrink-0 px-1">
              <button
                type="button"
                disabled={disabled || idx === 0}
                onClick={() => moveItem(idx, idx - 1)}
                className="w-5 h-5 flex items-center justify-center text-[var(--member-muted)] hover:text-[var(--member-ink)] disabled:opacity-20 disabled:hover:text-[var(--member-muted)] rounded text-xs transition-colors"
                title="Move up"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={disabled || idx === items.length - 1}
                onClick={() => moveItem(idx, idx + 1)}
                className="w-5 h-5 flex items-center justify-center text-[var(--member-muted)] hover:text-[var(--member-ink)] disabled:opacity-20 disabled:hover:text-[var(--member-muted)] rounded text-xs transition-colors"
                title="Move down"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>

            {/* Compact single-line input */}
            <input
              type="text"
              value={item}
              disabled={disabled}
              placeholder={placeholder}
              onChange={(e) => updateItem(idx, e.target.value)}
              className="flex-1 h-7 text-xs bg-transparent border-0 rounded px-2 text-[var(--member-ink)] focus:outline-none placeholder-[var(--member-subtle)]"
            />

            {/* Remove button */}
            <button
              type="button"
              disabled={disabled}
              onClick={() => removeItem(idx)}
              className="w-7 h-7 flex items-center justify-center text-[var(--member-muted)] hover:text-[var(--member-danger-ink)] hover:bg-[var(--member-danger-bg)] rounded transition-colors shrink-0"
              title="Remove item"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {!disabled && (
          <button
            type="button"
            onClick={addItem}
            className="text-xs text-[var(--member-accent)] hover:text-[var(--member-link-hover)] font-medium py-1 px-2.5 rounded hover:bg-[var(--member-tint)] inline-flex items-center gap-1 transition-colors border border-dashed border-[var(--member-line-strong)] hover:border-[var(--member-accent-border)]"
          >
            <Plus className="w-3 h-3" />
            <span>Add {label.toLowerCase().replace(/s$/, "")}</span>
          </button>
        )}
      </div>
    </div>
  );
}
