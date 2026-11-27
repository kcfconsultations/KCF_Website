import React from "react";
import { Plus, Trash2, Globe, ExternalLink } from "lucide-react";

const SUGGESTED_PLATFORMS = [
  "LinkedIn",
  "Instagram",
  "X (Twitter)",
  "YouTube",
  "GitHub",
  "Substack",
];

export default function SocialSettingsForm({
  value = { socialLinks: [] },
  onChange,
  locked = false,
}) {
  const links = Array.isArray(value.socialLinks) ? value.socialLinks : [];

  const updateLink = (index, field, val) => {
    const next = links.map((item, i) =>
      i === index ? { ...item, [field]: val } : item,
    );
    onChange({ ...value, socialLinks: next });
  };

  const addLink = (platformName = "") => {
    onChange({
      ...value,
      socialLinks: [...links, { name: platformName, url: "" }],
    });
  };

  const removeLink = (index) => {
    onChange({
      ...value,
      socialLinks: links.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-6 pt-1">
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Official Corporate & Social Channels
            </h4>
            <p className="text-[11px] font-mono text-[var(--member-muted)] mt-0.5">
              Configures social media links rendered across global navbar,
              contact cards, and footer
            </p>
          </div>
          <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)]">
            {links.length} {links.length === 1 ? "Channel" : "Channels"}
          </span>
        </div>

        {links.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-[var(--member-line)] rounded-lg space-y-3">
            <Globe className="w-8 h-8 mx-auto text-[var(--member-muted)] opacity-60" />
            <p className="text-xs font-mono text-[var(--member-muted)]">
              No corporate channels configured yet.
            </p>
            <button
              type="button"
              disabled={locked}
              onClick={() => addLink("LinkedIn")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-md bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add First Channel
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {links.map((link, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg border border-[var(--member-line)] bg-[var(--member-surface-elevated)] space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <label className="sm:col-span-4 space-y-1 block">
                    <span className="text-[11px] font-mono font-medium text-[var(--member-muted)] uppercase tracking-wider">
                      Platform Name
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. LinkedIn"
                      value={link.name || ""}
                      disabled={locked}
                      onChange={(e) => updateLink(idx, "name", e.target.value)}
                      className="w-full text-xs font-medium bg-[var(--member-surface)] border border-[var(--member-line)] rounded-md px-2.5 py-1.5 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                    />
                  </label>

                  <div className="sm:col-span-7 space-y-1">
                    <label className="space-y-1 block">
                      <span className="text-[11px] font-mono font-medium text-[var(--member-muted)] uppercase tracking-wider">
                        Target URL
                      </span>
                      <div className="relative">
                        <input
                          type="url"
                          placeholder="https://..."
                          value={link.url || ""}
                          disabled={locked}
                          onChange={(e) =>
                            updateLink(idx, "url", e.target.value)
                          }
                          className="w-full text-xs bg-[var(--member-surface)] border border-[var(--member-line)] rounded-md pl-2.5 pr-8 py-1.5 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
                        />
                        {link.url && (
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--member-muted)] hover:text-[var(--member-accent)]"
                            title="Open link in new tab"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </label>
                  </div>

                  <div className="sm:col-span-1 flex justify-end sm:pt-4">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => removeLink(idx)}
                      title="Remove channel"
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

        <div className="pt-2 border-t border-[var(--member-line)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-mono text-[var(--member-muted)] mr-1">
              Quick add:
            </span>
            {SUGGESTED_PLATFORMS.map((platform) => {
              const alreadyAdded = links.some(
                (l) => l.name?.toLowerCase() === platform.toLowerCase(),
              );
              if (alreadyAdded) return null;
              return (
                <button
                  key={platform}
                  type="button"
                  disabled={locked}
                  onClick={() => addLink(platform)}
                  className="text-[10px] font-mono px-2 py-0.5 rounded border border-[var(--member-line)] bg-[var(--member-surface-elevated)] text-[var(--member-ink)] hover:border-[var(--member-accent)] transition-colors"
                >
                  + {platform}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={locked}
            onClick={() => addLink("")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Custom Channel
          </button>
        </div>
      </div>
    </div>
  );
}
