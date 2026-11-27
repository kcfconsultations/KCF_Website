import React, { useId } from 'react';
import './title-underline.css';

/**
 * Shared two-stage signal underline for public-website titles:
 * solid cardinal circular anchor + sculpted cardinal bar, followed by
 * a platinum-slate relay dot + continuous tapering slate rail.
 */
export default function TitleUnderline({ align = 'left', className = '' }) {
  const uid = useId().replace(/:/g, '');
  const coreGradId = `${uid}-core`;
  const beamGradId = `${uid}-beam`;
  const relayGradId = `${uid}-relay`;
  const railGradId = `${uid}-rail`;

  const alignClass = align === 'center' ? 'title-underline--center' : '';

  return (
    <div
      className={`title-underline ${alignClass} ${className}`.trim()}
      data-part="title-underline"
      aria-hidden="true"
    >
      <svg
        className="title-underline-svg"
        viewBox="0 0 152 8"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={coreGradId} cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#F87171" />
            <stop offset="46%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1B" />
          </radialGradient>

          <linearGradient id={beamGradId} x1="11" y1="4" x2="75" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="48%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>

          <radialGradient id={relayGradId} cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FAFAFA" />
            <stop offset="55%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#94A3B8" />
          </radialGradient>

          <linearGradient id={railGradId} x1="91" y1="4" x2="152" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#CBD5E1" stopOpacity="0.86" />
            <stop offset="42%" stopColor="#94A3B8" stopOpacity="0.72" />
            <stop offset="78%" stopColor="#3F3F46" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#27272A" stopOpacity="0" />
          </linearGradient>
        </defs>

        <circle
          className="title-underline-core"
          cx="3"
          cy="4"
          r="2.5"
          fill={`url(#${coreGradId})`}
        />

        <g className="title-underline-beam">
          <path
            d="M12.5 2.5 C11.67 2.5 11 3.17 11 4 C11 4.83 11.67 5.5 12.5 5.5 L73.9 5.1 C74.51 5.1 75 4.61 75 4 C75 3.39 74.51 2.9 73.9 2.9 Z"
            fill={`url(#${beamGradId})`}
          />
          <path
            d="M12.8 2.85 L73.5 3.22"
            stroke="#F87171"
            strokeOpacity="0.48"
            strokeWidth="0.6"
            strokeLinecap="round"
          />
        </g>

        <g className="title-underline-tail">
          <circle
            cx="83.6"
            cy="4"
            r="1.6"
            fill={`url(#${relayGradId})`}
            fillOpacity="0.9"
          />
          <path
            d="M91.6 3.1 C91.1 3.1 90.7 3.5 90.7 4 C90.7 4.5 91.1 4.9 91.6 4.9 L151.45 4.55 C151.75 4.55 152 4.3 152 4 C152 3.7 151.75 3.45 151.45 3.45 Z"
            fill={`url(#${railGradId})`}
          />
        </g>
      </svg>
    </div>
  );
}
