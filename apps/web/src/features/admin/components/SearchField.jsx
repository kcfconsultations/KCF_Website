import React from "react";
import { Search } from "lucide-react";

export default function SearchField({
  value,
  onChange,
  label = "Search",
  placeholder,
}) {
  return (
    <label className="admin-search">
      <Search size={17} aria-hidden="true" />
      <span className="admin-sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder || label}
      />
    </label>
  );
}
