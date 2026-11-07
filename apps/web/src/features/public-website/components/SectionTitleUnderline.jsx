import React from 'react';

/**
 * Architectural, theme-accurate laser underline for section headings.
 * Provides a glowing crimson lead bar, ember apex dot, and fading guide track.
 */
export default function SectionTitleUnderline({ className = '' }) {
  return (
    <div className={`section-title-underline ${className}`} aria-hidden="true">
      <div className="section-title-underline-lead" />
      <div className="section-title-underline-dot" />
      <div className="section-title-underline-track" />
    </div>
  );
}
