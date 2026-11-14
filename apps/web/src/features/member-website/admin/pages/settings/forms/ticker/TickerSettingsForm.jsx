import TickerSymbolsField from "./TickerSymbolsField.jsx";
import React from "react";
import { TrendingUp } from "lucide-react";

export default function TickerSettingsForm({
  value = {
    enabled: true,
    disclosure: "",
    indianSymbols: [],
    usSymbols: [],
  },
  onChange,
  locked = false,
}) {
  const indian = Array.isArray(value.indianSymbols) ? value.indianSymbols : [];
  const us = Array.isArray(value.usSymbols) ? value.usSymbols : [];

  const updateField = (field, val) => {
    onChange({ ...value, [field]: val });
  };

  return (
    <div className="space-y-6 pt-1">
      {/* 1. Ticker Broadcast & Disclosures */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Financial Ticker Tape Controls
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            Global market ticker on public portal
          </span>
        </div>

        <div className="space-y-4">
          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Market Hours & Realtime Quote Disclosure
            </span>
            <textarea
              rows={2}
              placeholder="e.g. Market data delayed by 15 minutes. Equities reflect institutional watchlist benchmarks."
              value={value.disclosure || ""}
              disabled={locked}
              onChange={(e) => updateField("disclosure", e.target.value)}
              className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg p-3 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none resize-y"
            />
          </label>

          {/* Broadcast Live Toggle */}
          <div className="pt-3 border-t border-[var(--member-line)] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <label
                className="relative inline-flex items-center cursor-pointer"
                aria-label="Render Running Ticker Tape on Website"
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
              <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
                Render Running Ticker Tape on Website
              </span>
            </div>
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                value.enabled
                  ? "bg-[var(--member-tint)] text-[var(--member-accent)] border-[var(--member-accent-border)]"
                  : "bg-[var(--member-surface-elevated)] text-[var(--member-muted)] border-[var(--member-line)]"
              }`}
            >
              {value.enabled ? "TICKER ACTIVE" : "TICKER OFFLINE"}
            </span>
          </div>
        </div>
      </div>

      <TickerSymbolsField
        symbols={indian}
        onChange={(indianSymbols) =>
          updateField("indianSymbols", indianSymbols)
        }
        locked={locked}
        title="Indian Market Equities (NSE / BSE)"
        description="Tracked domestic large-cap & sector benchmarks"
        placeholder="e.g. RELIANCE, TCS"
        market="Indian"
      />
      <TickerSymbolsField
        symbols={us}
        onChange={(usSymbols) => updateField("usSymbols", usSymbols)}
        locked={locked}
        title="US Market Equities (NYSE / NASDAQ)"
        description="Global technology, financial, and healthcare leaders"
        placeholder="e.g. AAPL, NVDA"
        market="US"
      />
    </div>
  );
}
