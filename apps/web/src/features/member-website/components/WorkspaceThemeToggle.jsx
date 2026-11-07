import React, { useId } from "react";
import useWorkspaceTheme from "../hooks/useWorkspaceTheme.js";

const RAYS_ROTATIONS = [0, 45, 90, 135, 180, 225, 270, 315];

export default function WorkspaceThemeToggle({
  theme: propTheme,
  onToggle: propOnToggle,
}) {
  const hook = useWorkspaceTheme();
  const theme = propTheme || hook.theme;
  const toggle = propOnToggle || hook.toggleTheme;
  const isDark = theme === "dark";
  const rawId = useId();
  const maskId = `workspace-theme-mask-${rawId.replace(/[:]/g, "")}`;

  return (
    <button
      type="button"
      className="workspace-theme-toggle"
      onClick={toggle}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
    >
      <svg
        viewBox="0 0 24 24"
        className={`theme-morph-svg ${isDark ? "is-dark" : "is-light"}`}
        fill="currentColor"
        aria-hidden="true"
        width="17"
        height="17"
      >
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <circle
            className="theme-mask-cutout"
            cx={isDark ? 17 : 26}
            cy={isDark ? 8 : -4}
            r={isDark ? 5.8 : 0}
            fill="black"
          />
        </mask>
        <circle
          className="theme-core-circle"
          cx="12"
          cy="12"
          r={isDark ? 6 : 4.75}
          mask={`url(#${maskId})`}
        />
        <g className="theme-rays-group">
          {RAYS_ROTATIONS.map((deg, idx) => (
            <g key={deg} transform={`rotate(${deg} 12 12)`}>
              <line
                x1="12"
                y1="1.5"
                x2="12"
                y2="4.2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className={`theme-ray theme-ray-${idx}`}
              />
            </g>
          ))}
        </g>
      </svg>
    </button>
  );
}
