import React from "react";
import { BookOpen, Trophy, Briefcase, Lightbulb } from "lucide-react";
import { content } from "../content.js";
import { StopHeading } from "./StopParts.jsx";
const icons = { BookOpen, Trophy, Briefcase, Lightbulb };
export default function Stop05Kcf() {
  const c = content.kcf;
  return (
    <div className="ap-stop ap-kcf" data-stop="s05-kcf">
      <StopHeading {...c} />
      <ul className="ap-pillar-cards">
        {c.pillars.map((pillar, i) => {
          const Icon = icons[pillar.icon];
          return (
            <li
              className="ap-card ap-chip-card"
              data-card={i}
              style={{ "--i": i }}
              key={pillar.title}
            >
              <Icon className="ap-pillar-icon" aria-hidden="true" />
              <h4>
                <span className="ap-reading-heading">{pillar.title}</span>
              </h4>
              <p>{pillar.body}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
