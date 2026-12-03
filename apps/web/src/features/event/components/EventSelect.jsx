import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/**
 * Minimalistic dark-theme custom select for the KCF event registration form.
 * Avoids native OS <select> popup styling bugs, prevents re-selecting the placeholder,
 * and supports keyboard navigation (ArrowUp/Down, Enter, Escape) + outside click close.
 */
export default function EventSelect({
  id,
  name,
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
  className = "",
  invalid = false,
  errorId,
  describedBy,
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value) || null;
  const listboxId = `${id}-listbox`;

  useEffect(() => {
    if (!open || typeof document === "undefined") return undefined;

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function openMenu() {
    const idx = options.findIndex((opt) => opt.value === value);
    setActiveIndex(idx >= 0 ? idx : 0);
    setOpen(true);
  }

  function selectOption(opt) {
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleTriggerKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setActiveIndex((i) => (i + 1) % options.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setActiveIndex((i) => (i <= 0 ? options.length - 1 : i - 1));
      }
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else if (activeIndex >= 0 && options[activeIndex]) {
        selectOption(options[activeIndex]);
      }
    }
  }

  const ariaDescribedBy = [describedBy, invalid ? errorId : null]
    .filter(Boolean)
    .join(" ") || undefined;

  return (
    <div
      ref={rootRef}
      className={`relative ${className}`}
      data-part="event-select"
    >
      {/* Hidden input keeps FormData(form) working seamlessly */}
      {name ? <input type="hidden" name={name} value={value} /> : null}

      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-invalid={invalid ? "true" : "false"}
        aria-describedby={ariaDescribedBy}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        data-invalid={invalid ? "true" : "false"}
        className={`flex h-[38px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-sm transition-colors outline-none ${
          invalid
            ? "border-[#ED2338]/75 bg-[#261215] text-[#F0EDE5]"
            : open
              ? "border-[#ED2338]/60 bg-[#141414] text-[#F0EDE5] ring-2 ring-[#ED2338]/20"
              : "border-white/[0.1] bg-[#111111] text-[#F0EDE5] hover:border-white/[0.2]"
        }`}
      >
        <span
          className={`truncate ${
            selectedOption
              ? selectedOption.value === ""
                ? "text-sm font-normal text-[#A3A3A3]"
                : "font-medium text-[#F0EDE5]"
              : "text-xs font-medium tracking-[0.06em] text-[#777777] uppercase"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-[#888888] transition-transform duration-200 ${
            open ? "rotate-180 text-[#ED2338]" : ""
          }`}
        />
      </button>

      {open ? (
        <div
          id={listboxId}
          role="listbox"
          className="absolute right-0 left-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-white/[0.12] bg-[#141414] p-1.5 shadow-[0_18px_48px_rgba(0,0,0,0.75)]"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isActive = idx === activeIndex;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectOption(opt)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  isSelected
                    ? "bg-white/[0.09] font-medium text-[#F0EDE5]"
                    : isActive
                      ? "bg-white/[0.05] text-[#F0EDE5]"
                      : "text-[#C8C5BE] hover:bg-white/[0.05] hover:text-[#F0EDE5]"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected ? (
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-[#ED2338]"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
