import { useContent, useSite } from '../../content/ContentProvider.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { RADAR_LAYOUT, getRadarLayout } from '../../lib/radarLayout.js';

const BRAND_RED = '#ef233c';

function classNames(...values) {
  return values.filter(Boolean).join(' ');
}

function KLetter() {
  return (
    <svg data-part="logo-letter" data-letter="K" className="h-full w-0 min-w-0 flex-1" preserveAspectRatio="none" viewBox="12 10 78 90" aria-hidden="true">
      <rect fill="#FFFFFF" height="90" width="14" x="12" y="10" />
      <path d="M 26 58 L 74 12 L 90 12 L 38 60 Z" fill={BRAND_RED} />
      <path d="M 32 50 L 86 100 L 70 100 L 22 56 Z" fill="#FFFFFF" />
    </svg>
  );
}

function CLetter({ width }) {
  return (
    <svg
      data-part="logo-letter"
      data-letter="C"
      className="h-full shrink-0"
      style={{ width }}
      preserveAspectRatio="xMidYMid meet"
      viewBox="5 10 79 90"
      aria-hidden="true"
    >
      <path
        d="M 83.44 24.89 A 45 45 0 1 0 83.44 85.11 L 73.04 75.74 A 31 31 0 1 1 73.04 34.26 Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function FLetter() {
  return (
    <svg data-part="logo-letter" data-letter="F" className="h-full w-0 min-w-0 flex-1" preserveAspectRatio="none" viewBox="12 10 84 90" aria-hidden="true">
      <rect fill={BRAND_RED} height="13.5" width="84" x="12" y="10" />
      <rect fill="#FFFFFF" height="90" width="14" x="12" y="10" />
      <rect fill="#FFFFFF" height="13.5" width="56" x="12" y="48" />
    </svg>
  );
}

function KcfMonogram({ layout }) {
  const site = useSite();
  const cWidth = layout.letterHeight * (79 / 90);
  const rowWidth = layout.letterWidth * 2 + cWidth + layout.gap * 2;
  const rowLeft = (layout.ringADiameter - rowWidth) / 2;

  return (
    <div
      data-part="monogram"
      className="absolute inset-0 z-20 origin-center"
    >
      <div
        data-part="monogram-letters"
        className="absolute flex items-start"
        style={{ left: rowLeft, top: layout.rowTop, width: rowWidth, height: layout.letterHeight, gap: layout.gap }}
      >
        <KLetter />
        <CLetter width={cWidth} />
        <FLetter />
      </div>
      <div data-part="wordmark" className="absolute inset-x-0 top-[58%] flex flex-col items-center font-mono text-[11px] font-bold tracking-[0.24em] sm:text-[12px]">
        {site.legalName.toUpperCase().split(' ').map((word) => (
          <span key={word} className="leading-relaxed">
            <span className="text-[#ff2442]">{word[0]}</span>
            <span className="text-white">{word.slice(1)}</span>
          </span>
        ))}
        <span className="mt-2 h-0.5 w-24 bg-[#ff2442] shadow-[0_0_10px_#ff2442]" />
      </div>
    </div>
  );
}

function RadarBadge({ badge }) {
  return (
    <div
      className={classNames(
        'absolute z-20 flex items-center gap-1.5 rounded-full border bg-black/65 px-2 py-1 font-mono text-[8px] font-semibold text-zinc-200 shadow-[0_8px_20px_rgba(0,0,0,0.5)] backdrop-blur-md sm:gap-2 sm:px-2.5 sm:text-[9px]',
        badge.className,
        badge.active ? 'border-red-500/45' : 'border-white/15',
      )}
    >
      <span
        className={classNames(
          'h-1.5 w-1.5 rounded-full',
          badge.active ? 'bg-red-500 shadow-[0_0_8px_#ef233c]' : 'bg-white/70',
        )}
      />
      <span>{badge.label}</span>
    </div>
  );
}

function getInitialRadarDiameter() {
  if (typeof window === 'undefined') return 280;
  if (window.innerWidth >= 1024) return 420;
  if (window.innerWidth >= 640) return 380;
  return 310;
}

export default function RadarVisual() {
  const content = useContent('home');
  const positions = ['top-[8%] left-[13%] sm:left-[17%]', 'top-[34%] right-[-1%] sm:right-[2%]', 'bottom-[10%] right-[8%] sm:right-[14%]'];
  const RADAR_BADGES = content.radarBadges.map((b, i) => ({ ...b, className: positions[i] }));
  const [diameter, setDiameter] = useState(getInitialRadarDiameter);
  const ringRef = useRef(null);
  const layout = getRadarLayout(diameter);

  useEffect(() => {
    const ring = ringRef.current;
    const updateSize = () => {
      if (ring && ring.clientWidth) {
        setDiameter((prev) => (prev === ring.clientWidth ? prev : ring.clientWidth));
      }
    };
    const observer = new ResizeObserver(updateSize);
    updateSize();
    observer.observe(ring);
    return () => observer.disconnect();
  }, []);

  return (
    <figure data-component="strategy-radar" className="relative flex select-none flex-col items-center justify-center p-2">
      <figcaption className="sr-only">KCF strategy engine.</figcaption>
      <div id="strategy-engine" data-part="engine-card" className="relative flex flex-col items-center justify-center bg-transparent">
        <div ref={ringRef} data-part="radar-viewport" className="relative h-[310px] w-[310px] shrink-0 sm:h-[380px] sm:w-[380px] lg:h-[420px] lg:w-[420px]">
          {/* Circular opaque dark backdrop: blocks dynamic background effect ONLY inside the circular radar area */}
          <div
            data-part="circular-backdrop"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-[#0a0a0c] shadow-[0_0_60px_rgba(0,0,0,0.85),0_0_30px_rgba(255,46,46,0.12)] border border-red-500/30"
          />

          <div data-part="radar-decoration" aria-hidden="true" className="pointer-events-none absolute inset-0">
            {/* A is the outermost circle; B is the next circle, 16px inside it. */}
            <div data-ring="A" className="absolute inset-0 rounded-full border border-red-500/30" />
            <div data-ring="B" style={{ inset: RADAR_LAYOUT.ringBInset }} className="absolute rounded-full border border-dashed border-zinc-700/60" />
            <div className="absolute inset-10 rounded-full border border-zinc-800/80 border-b-red-500/40 border-t-red-500/60 animate-spin-reverse-slow" />
            <div className="absolute inset-16 rounded-full border border-zinc-800 bg-zinc-950/70" />
            <div className="absolute inset-0 overflow-hidden rounded-full animate-spin-slow">
              <div className="h-1/2 w-1/2 origin-bottom-right rounded-tl-full bg-gradient-to-br from-red-600/25 via-red-600/5 to-transparent" />
            </div>
          </div>
          <div data-part="radar-badges" aria-hidden="true" className="absolute inset-0">
            {RADAR_BADGES.map((badge) => <RadarBadge key={badge.label} badge={badge} />)}
          </div>

          <KcfMonogram layout={layout} />
        </div>
      </div>
    </figure>
  );
}
