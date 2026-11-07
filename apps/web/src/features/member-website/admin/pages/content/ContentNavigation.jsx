import React from "react";

import { contentSections } from "./content-sections.js";
import { sectionIcons } from "./section-presentation.js";
export default function ContentNavigation({ sectionKey, creating, onSelect }) {
  return (
    <aside>
      <nav aria-label="Content settings">
        {contentSections.map((item, index) => {
          const Icon = sectionIcons[item.key];
          return (
            <React.Fragment key={item.key}>
              {(index === 0 || index === 4) && (
                <span className="content-nav-heading">
                  {index === 0 ? "Site settings" : "Collections"}
                </span>
              )}
              <button
                key={item.key}
                disabled={creating}
                aria-current={sectionKey === item.key ? "page" : undefined}
                onClick={() => onSelect(item.key)}
              >
                <Icon size={15} aria-hidden="true" />
                {item.label}
              </button>
            </React.Fragment>
          );
        })}
      </nav>
    </aside>
  );
}
