import React from "react";
import EventSettingsForm from "../forms/EventSettingsForm.jsx";
import SocialSettingsForm from "../forms/SocialSettingsForm.jsx";
import FooterSettingsForm from "../forms/FooterSettingsForm.jsx";
import TickerSettingsForm from "../forms/ticker/TickerSettingsForm.jsx";
import RadarEntryForm from "../forms/RadarEntryForm.jsx";
import { sectionFields, mergeSection } from "../settings-model.js";

export default function SettingsEntryForm({
  entry,
  section,
  locked,
  changed = false,
  onChange,
  onAction,
}) {
  if (section.key === "radar") {
    return (
      <RadarEntryForm
        entry={entry}
        locked={locked}
        changed={changed}
        onChange={onChange}
        onAction={onAction}
      />
    );
  }

  // Direct sections (social, footer, ticker)
  const currentSectionValue = sectionFields(entry.payload || {}, section.key);

  const handleValueChange = (updatedSectionValue) => {
    const nextPayload = mergeSection(
      entry.payload || {},
      updatedSectionValue,
      section.key,
    );
    onChange({
      ...entry,
      payload: nextPayload,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (locked || !changed) return;
    onAction("save");
  };

  let formComponent = null;
  if (section.key === "event") {
    formComponent = (
      <EventSettingsForm
        value={currentSectionValue}
        onChange={handleValueChange}
        locked={locked}
      />
    );
  } else if (section.key === "social") {
    formComponent = (
      <SocialSettingsForm
        value={currentSectionValue}
        onChange={handleValueChange}
        locked={locked}
      />
    );
  } else if (section.key === "footer") {
    formComponent = (
      <FooterSettingsForm
        value={currentSectionValue}
        onChange={handleValueChange}
        locked={locked}
      />
    );
  } else if (section.key === "ticker") {
    formComponent = (
      <TickerSettingsForm
        value={currentSectionValue}
        onChange={handleValueChange}
        locked={locked}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formComponent}
      <div className="flex justify-end pt-2">
        <button
          className="admin-primary inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[var(--member-accent)] hover:opacity-90 disabled:opacity-40 transition-opacity"
          type="submit"
          disabled={locked || !changed}
        >
          Save draft
        </button>
      </div>
    </form>
  );
}
