import React from "react";

import {
  CalendarDays,
  Link2,
  PanelBottom,
  Radio,
  Users,
  Layers,
  Briefcase,
  FlaskConical,
  Radar,
} from "lucide-react";

export const sectionIcons = {
  event: CalendarDays,
  social: Link2,
  footer: PanelBottom,
  ticker: Radio,
  members: Users,
  teams: Layers,
  cases: Briefcase,
  simulators: FlaskConical,
  radar: Radar,
};
export const sectionDescriptions = {
  event: "Manage the event link and its visibility across the website.",
  social: "Keep your public social profiles connected and up to date.",
  footer: "Edit the closing message and contact links on every page.",
  ticker: "Manage the market ticker symbols and disclosure copy.",
  members: "The people behind KCF. Manage profiles, roles, and affiliations.",
  teams: "Organize the teams that bring the work together.",
  cases: "Showcase your work with considered, well-documented case studies.",
  simulators:
    "Build the interactive cases visitors can explore and learn from.",
  radar: "Curate the stories and locations on the interactive globe.",
};
