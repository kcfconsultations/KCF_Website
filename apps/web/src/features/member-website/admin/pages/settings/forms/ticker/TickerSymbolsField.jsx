import React, { useState } from "react";
import { Plus, X } from "lucide-react";
export default function TickerSymbolsField({
  symbols,
  onChange,
  locked,
  title,
  description,
  placeholder,
  market,
}) {
  const [input, setInput] = useState("");
  function addSymbol() {
    const symbol = input.trim().toUpperCase();
    if (!symbol || symbols.includes(symbol)) return;
    onChange([...symbols, symbol]);
    setInput("");
  }
  function removeSymbol(symbol) {
    onChange(symbols.filter((value) => value !== symbol));
  }
  return (
    <>
      {/* 2. Indian Equities (NSE/BSE) */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              {title}
            </h4>
            <p className="text-[11px] font-mono text-[var(--member-muted)] mt-0.5">
              {description}
            </p>
          </div>
          <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)]">
            {symbols.length} {symbols.length === 1 ? "Symbol" : "Symbols"}
          </span>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 min-h-[42px] p-2.5 rounded-lg border border-[var(--member-line)] bg-[var(--member-surface-elevated)] items-center">
            {symbols.length === 0 ? (
              <span className="text-xs font-mono text-[var(--member-muted)] px-1">
                No symbols configured.
              </span>
            ) : (
              symbols.map((sym) => (
                <span
                  key={sym}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--member-surface)] border border-[var(--member-line)] text-xs font-mono font-semibold text-[var(--member-ink)] shadow-2xs group"
                >
                  {sym}
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => removeSymbol(sym)}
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
              placeholder={placeholder}
              aria-label={`Add ${market} stock symbol`}
              value={input}
              disabled={locked}
              onChange={(e) => setInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSymbol();
                }
              }}
              className="text-xs uppercase font-mono font-semibold bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none flex-1"
            />
            <button
              type="button"
              disabled={locked || !input.trim()}
              onClick={addSymbol}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-mono font-medium rounded-lg bg-[var(--member-surface-elevated)] border border-[var(--member-line)] text-[var(--member-ink)] hover:border-[var(--member-accent)] disabled:opacity-40 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
