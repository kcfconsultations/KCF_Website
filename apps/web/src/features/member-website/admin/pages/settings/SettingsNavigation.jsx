import React from "react";
import {
  Share2,
  PanelBottom,
  TrendingUp,
  Compass,
  Sparkles,
} from "lucide-react";
import { settingsSections } from "./settings-sections.js";

const settingsIcons = {
  social: Share2,
  footer: PanelBottom,
  ticker: TrendingUp,
  radar: Compass,
  event: Sparkles,
};

export default function SettingsNavigation({ sectionKey, creating, onSelect }) {
  return (
    <aside>
      <nav aria-label="Site settings sections">
        <span className="content-nav-heading">Site Settings</span>
        {settingsSections.map((item) => {
          const Icon = settingsIcons[item.key] || Compass;
          return (
            <button
              key={item.key}
              disabled={creating}
              aria-current={sectionKey === item.key ? "page" : undefined}
              onClick={() => onSelect(item.key)}
            >
              <Icon size={15} aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
