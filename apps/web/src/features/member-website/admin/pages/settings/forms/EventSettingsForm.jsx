import React from "react";

export default function EventSettingsForm({
  value = {
    enabled: false,
    label: "Join The Event",
    url: "",
    dashboardUrl: "",
  },
  onChange,
  locked = false,
}) {
  const updateField = (field, val) => {
    onChange({ ...value, [field]: val });
  };

  return (
    <div className="space-y-5 pt-1">
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-4 shadow-xs">
        {/* Toggle Switch matching Ticker Tab */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--member-line)]">
          <div className="space-y-0.5">
            <span className="text-xs font-semibold text-[var(--member-ink)] block">
              Enable button
            </span>
            <span className="text-[11px] text-[var(--member-muted)]">
              {value.enabled
                ? "Active on public pages & workspaces"
                : "Hidden from public pages & workspaces"}
            </span>
          </div>

          <label
            className="relative inline-flex items-center cursor-pointer"
            aria-label="Toggle button visibility"
          >
            <input
              type="checkbox"
              checked={Boolean(value.enabled)}
              disabled={locked}
              onChange={(e) => updateField("enabled", e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-[var(--member-line-strong)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--member-accent)]" />
          </label>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <label className="space-y-1 block">
            <span className="text-xs font-medium text-[var(--member-ink)]">
              Button label
            </span>
            <input
              type="text"
              placeholder="Join The Event"
              value={value.label || ""}
              disabled={locked}
              onChange={(e) => updateField("label", e.target.value)}
              className="w-full text-xs font-medium bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1 block">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--member-ink)]">
                Registration URL
              </span>
              {value.url && (
                <a
                  href={value.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-[var(--member-accent)] hover:underline flex items-center gap-1 font-mono"
                >
                  Test link ↗
                </a>
              )}
            </div>
            <input
              type="url"
              placeholder="https://..."
              value={value.url || ""}
              disabled={locked}
              onChange={(e) => updateField("url", e.target.value)}
              className="w-full text-xs font-mono bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none placeholder-[var(--member-subtle)]"
            />
          </label>

          <label className="space-y-1 block md:col-span-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--member-ink)]">
                Event dashboard URL
              </span>
              {value.dashboardUrl && (
                <a
                  href={value.dashboardUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-[var(--member-accent)] hover:underline flex items-center gap-1 font-mono"
                >
                  Test link ↗
                </a>
              )}
            </div>
            <input
              type="url"
              placeholder="https://..."
              value={value.dashboardUrl || ""}
              disabled={locked}
              onChange={(e) => updateField("dashboardUrl", e.target.value)}
              className="w-full text-xs font-mono bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none placeholder-[var(--member-subtle)]"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
