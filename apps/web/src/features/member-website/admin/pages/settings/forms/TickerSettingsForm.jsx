import React, { useState } from "react";
import { TrendingUp, Plus, X } from "lucide-react";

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
  const [newIndian, setNewIndian] = useState("");
  const [newUs, setNewUs] = useState("");

  const indian = Array.isArray(value.indianSymbols) ? value.indianSymbols : [];
  const us = Array.isArray(value.usSymbols) ? value.usSymbols : [];

  const updateField = (field, val) => {
    onChange({ ...value, [field]: val });
  };

  const addIndianSymbol = () => {
    const sym = newIndian.trim().toUpperCase();
    if (!sym || indian.includes(sym)) return;
    onChange({ ...value, indianSymbols: [...indian, sym] });
    setNewIndian("");
  };

  const removeIndianSymbol = (sym) => {
    onChange({
      ...value,
      indianSymbols: indian.filter((s) => s !== sym),
    });
  };

  const addUsSymbol = () => {
    const sym = newUs.trim().toUpperCase();
    if (!sym || us.includes(sym)) return;
    onChange({ ...value, usSymbols: [...us, sym] });
    setNewUs("");
  };

  const removeUsSymbol = (sym) => {
    onChange({
      ...value,
      usSymbols: us.filter((s) => s !== sym),
    });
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

      {/* 2. Indian Equities (NSE/BSE) */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Indian Market Equities (NSE / BSE)
            </h4>
            <p className="text-[11px] font-mono text-[var(--member-muted)] mt-0.5">
              Tracked domestic large-cap & sector benchmarks
            </p>
          </div>
          <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)]">
            {indian.length} {indian.length === 1 ? "Symbol" : "Symbols"}
          </span>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 min-h-[42px] p-2.5 rounded-lg border border-[var(--member-line)] bg-[var(--member-surface-elevated)] items-center">
            {indian.length === 0 ? (
              <span className="text-xs font-mono text-[var(--member-muted)] px-1">
                No Indian symbols configured.
              </span>
            ) : (
              indian.map((sym) => (
                <span
                  key={sym}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--member-surface)] border border-[var(--member-line)] text-xs font-mono font-semibold text-[var(--member-ink)] shadow-2xs group"
                >
                  {sym}
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => removeIndianSymbol(sym)}
                    className="text-[var(--member-muted)] group-hover:text-red-500 transition-colors"
                    title={`Remove ${sym}`}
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
              placeholder="e.g. RELIANCE, TCS"
              aria-label="Add Indian stock symbol"
              value={newIndian}
              disabled={locked}
              onChange={(e) => setNewIndian(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addIndianSymbol();
                }
              }}
              className="text-xs uppercase font-mono font-semibold bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none flex-1"
            />
            <button
              type="button"
              disabled={locked || !newIndian.trim()}
              onClick={addIndianSymbol}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-mono font-medium rounded-lg bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] disabled:opacity-40 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>
      </div>

      {/* 3. US Equities (NYSE/NASDAQ) */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              US Market Equities (NYSE / NASDAQ)
            </h4>
            <p className="text-[11px] font-mono text-[var(--member-muted)] mt-0.5">
              Global technology, financial, and healthcare leaders
            </p>
          </div>
          <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)]">
            {us.length} {us.length === 1 ? "Symbol" : "Symbols"}
          </span>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 min-h-[42px] p-2.5 rounded-lg border border-[var(--member-line)] bg-[var(--member-surface-elevated)] items-center">
            {us.length === 0 ? (
              <span className="text-xs font-mono text-[var(--member-muted)] px-1">
                No US symbols configured.
              </span>
            ) : (
              us.map((sym) => (
                <span
                  key={sym}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--member-surface)] border border-[var(--member-line)] text-xs font-mono font-semibold text-[var(--member-ink)] shadow-2xs group"
                >
                  {sym}
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => removeUsSymbol(sym)}
                    className="text-[var(--member-muted)] group-hover:text-red-500 transition-colors"
                    title={`Remove ${sym}`}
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
              placeholder="e.g. AAPL, NVDA"
              aria-label="Add US stock symbol"
              value={newUs}
              disabled={locked}
              onChange={(e) => setNewUs(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addUsSymbol();
                }
              }}
              className="text-xs uppercase font-mono font-semibold bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none flex-1"
            />
            <button
              type="button"
              disabled={locked || !newUs.trim()}
              onClick={addUsSymbol}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-mono font-medium rounded-lg bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] disabled:opacity-40 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
