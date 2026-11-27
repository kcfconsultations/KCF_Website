import React from "react";
import { Search } from "lucide-react";

export default function SearchField({
  label,
  placeholder = "Search…",
  value,
  onChange,
  className = "",
}) {
  return (
    <label className={`member-search ${className}`.trim()}>
      <Search size={15} aria-hidden="true" />
      <span className="member-sr-only">{label}</span>
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
