import React from "react";

/**
 * Bespoke editorial SVG symbols for the 7 KCF recruitment domains.
 * Designed on a 24x24 grid for crisp rendering at both 20px (rail) and 24px (dossier).
 */
export default function DomainIconSvg({ domainId, className = "h-5 w-5" }) {
  const sharedProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": "true",
    className,
  };

  switch (domainId) {
    case "marketing":
      // Megaphone with dual broadcast waves
      return (
        <svg {...sharedProps}>
          <path
            d="M3.5 10v4a1 1 0 0 0 1 1H7l6.5 3.6a.8.8 0 0 0 1.2-.7V6.1a.8.8 0 0 0-1.2-.7L7 9H4.5a1 1 0 0 0-1 1Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M7 15l1.3 4.2a1 1 0 0 0 1.25.66l1.15-.38a1 1 0 0 0 .64-1.26L10.3 15"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M17.5 9.2a4 4 0 0 1 0 5.6M19.8 7a7.2 7.2 0 0 1 0 10"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      );

    case "operations":
      // Precision 8-tooth gear with central axle
      return (
        <svg {...sharedProps}>
          <path
            d="M12 3.2v2.1M12 18.7v2.1M3.2 12h2.1M18.7 12h2.1M5.78 5.78l1.48 1.48M16.74 16.74l1.48 1.48M18.22 5.78l-1.48 1.48M7.26 16.74l-1.48 1.48"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle
            cx="12"
            cy="12"
            r="5.6"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <circle cx="12" cy="12" r="2.1" stroke="currentColor" strokeWidth="1.75" />
        </svg>
      );

    case "pr":
      // Connected 3-node bridge network
      return (
        <svg {...sharedProps}>
          <path
            d="M8.5 10.6 15.2 6.8M8.5 13.4l6.7 3.8M17.5 8.5v7"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle
            cx="6.2"
            cy="12"
            r="2.7"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <circle
            cx="17.5"
            cy="5.8"
            r="2.4"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <circle
            cx="17.5"
            cy="18.2"
            r="2.4"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
          />
        </svg>
      );

    case "project-rnd":
      // Strategic compass needle
      return (
        <svg {...sharedProps}>
          <circle
            cx="12"
            cy="12"
            r="8.5"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="m15.7 8.3-2.3 5-5.1 2.4 2.3-5 5.1-2.4Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="1.1" fill="currentColor" />
        </svg>
      );

    case "tech":
      // Clean terminal code brackets
      return (
        <svg {...sharedProps}>
          <rect
            x="3.2"
            y="4.5"
            width="17.6"
            height="15"
            rx="3"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="m9.2 9.5-2.6 2.5 2.6 2.5M14.8 9.5l2.6 2.5-2.6 2.5M12.9 8.8l-1.8 6.4"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "creative":
      // Vector pen nib & anchor point
      return (
        <svg {...sharedProps}>
          <path
            d="M12 3.5 18.5 14l-3.5 3.5H9L5.5 14 12 3.5Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M12 3.5v7.2M8.5 20.5h7"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" />
        </svg>
      );

    case "event-management":
    default:
      // Stage pass / live spotlight frame
      return (
        <svg {...sharedProps}>
          <rect
            x="4"
            y="5"
            width="16"
            height="14.5"
            rx="2.8"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M8.2 3.2v3.2M15.8 3.2v3.2M4 9.5h16"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="m12 11.8.8 1.6 1.7.25-1.25 1.2.3 1.7-1.55-.8-1.55.8.3-1.7-1.25-1.2 1.7-.25.8-1.6Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
