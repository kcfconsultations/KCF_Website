import React from "react";

import { contentSections } from "./content-sections.js";
import { sectionIcons } from "./section-presentation.js";
export default function ContentNavigation({ sectionKey, creating, onSelect }) {
  return (
    <aside>
      <nav aria-label="Content sections">
        <span className="content-nav-heading">Collections</span>
        {contentSections.map((item) => {
          const Icon = sectionIcons[item.key];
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
