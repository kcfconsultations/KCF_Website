import React from "react";
import { Compass, MapPin, Gauge } from "lucide-react";

const PRESET_COORDINATES = [
  { city: "London", lat: 51.5074, lon: -0.1278 },
  { city: "New York", lat: 40.7128, lon: -74.006 },
  { city: "San Francisco", lat: 37.7749, lon: -122.4194 },
  { city: "Singapore", lat: 1.3521, lon: 103.8198 },
  { city: "Dubai", lat: 25.2048, lon: 55.2708 },
  { city: "Tokyo", lat: 35.6762, lon: 139.6503 },
  { city: "Bengaluru", lat: 12.9716, lon: 77.5946 },
  { city: "Mumbai", lat: 19.076, lon: 72.8777 },
];

export default function RadarEntryForm({
  entry,
  locked = false,
  changed = false,
  onChange,
  onAction,
}) {
  const payload = entry.payload || {};

  const updateField = (field, val) => {
    onChange({
      ...entry,
      payload: { ...payload, [field]: val },
    });
  };

  const applyPreset = (preset) => {
    onChange({
      ...entry,
      payload: {
        ...payload,
        tag: payload.tag || `${preset.city} Hub`,
        lat: preset.lat,
        lon: preset.lon,
      },
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (locked || !changed) return;
    onAction("save");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pt-1">
      {/* 1. Node Identification & Practice Area */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              3D Globe Operational Node
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            Rendered on interactive 3D hero globe
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Desk / City Badge Tag
            </span>
            <input
              type="text"
              placeholder="e.g. London HQ or Singapore Lab"
              value={payload.tag || ""}
              disabled={locked}
              onChange={(e) => updateField("tag", e.target.value)}
              className="w-full text-xs font-medium bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Practice Category
            </span>
            <input
              type="text"
              placeholder="e.g. Deep Tech & AI, Commercialization"
              value={payload.category || ""}
              disabled={locked}
              onChange={(e) => updateField("category", e.target.value)}
              className="w-full text-xs bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Node Display Label
            </span>
            <input
              type="text"
              placeholder="e.g. Katalyst Strategic Engine"
              value={payload.label || ""}
              disabled={locked}
              onChange={(e) => updateField("label", e.target.value)}
              className="w-full text-xs font-semibold bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Headline Impact Metric
            </span>
            <div className="relative">
              <input
                type="text"
                placeholder="e.g. 99.4% Predictive Velocity"
                value={payload.metric || ""}
                disabled={locked}
                onChange={(e) => updateField("metric", e.target.value)}
                className="w-full text-xs font-mono font-semibold bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg pl-8 pr-3 py-2 text-[var(--member-accent)] focus:border-[var(--member-accent)] focus:outline-none"
              />
              <Gauge className="w-3.5 h-3.5 text-[var(--member-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </label>
        </div>
      </div>

      {/* 2. Globe Coordinates & Geo-location */}
      <div className="p-5 rounded-xl border border-[var(--member-line)] bg-[var(--member-surface)] space-y-5 shadow-xs">
        <div className="border-b border-[var(--member-line)] pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[var(--member-accent)]" />
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--member-ink)] font-bold">
              Spatial Coordinates
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[var(--member-muted)]">
            Latitude (-90 to +90) & Longitude (-180 to +180)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Latitude (°N / °S)
            </span>
            <input
              type="number"
              step="0.0001"
              placeholder="e.g. 51.5074"
              value={payload.lat ?? ""}
              disabled={locked}
              onChange={(e) =>
                updateField(
                  "lat",
                  e.target.value === "" ? "" : Number(e.target.value),
                )
              }
              className="w-full text-xs font-mono bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-mono font-medium text-[var(--member-ink)]">
              Longitude (°E / °W)
            </span>
            <input
              type="number"
              step="0.0001"
              placeholder="e.g. -0.1278"
              value={payload.lon ?? ""}
              disabled={locked}
              onChange={(e) =>
                updateField(
                  "lon",
                  e.target.value === "" ? "" : Number(e.target.value),
                )
              }
              className="w-full text-xs font-mono bg-[var(--member-surface-elevated)] border border-[var(--member-line)] rounded-lg px-3 py-2 text-[var(--member-ink)] focus:border-[var(--member-accent)] focus:outline-none"
            />
          </label>
        </div>

        {/* Quick presets */}
        <div className="pt-2 border-t border-[var(--member-line)] flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-mono text-[var(--member-muted)] mr-1">
            Quick City Presets:
          </span>
          {PRESET_COORDINATES.map((p) => (
            <button
              key={p.city}
              type="button"
              disabled={locked}
              onClick={() => applyPreset(p)}
              className="text-[10px] font-mono px-2 py-0.5 rounded border border-[var(--member-line)] bg-[var(--member-surface-elevated)] text-[var(--member-ink)] hover:border-[var(--member-accent)] transition-colors"
            >
              {p.city}
            </button>
          ))}
        </div>
      </div>

      {/* Save Draft Action Button */}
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
