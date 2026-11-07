import { useContent } from '../../content/ContentProvider.jsx';
import React, { useRef, useState, useMemo, useCallback } from 'react';
import { ArrowRight } from 'lucide-react';
import RadarVisual from './RadarVisual.jsx';
import CatalystEmberCanvas from '../../components/CatalystEmberCanvas.jsx';

export default function Hero({ onExplorePillars }) {
  const content = useContent('home');
  const heroRef = useRef(null);
  const headlineRef = useRef(null);
  const wrapperRef = useRef(null);

  const [mousePos, setMousePos] = useState({ x: '35%', y: '50%' });
  const [is3dHovered, setIs3dHovered] = useState(false);
  const [tilt, setTilt] = useState({ x: '0deg', y: '0deg' });
  const [shadows, setShadows] = useState({
    x1: '0px',
    y1: '0px',
    x2: '0px',
    y2: '0px',
    x3: '0px',
    y3: '0px',
  });

  // Ambient mouse illumination across hero section (Stitch logic)
  const handleHeroMouseMove = useCallback((e) => {
    if (is3dHovered) return;
    if (!headlineRef.current) return;
    const rect = headlineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMousePos({ x: `${Math.round(x)}px`, y: `${Math.round(y)}px` });
  }, [is3dHovered]);

  // Precise 3D perspective tilt & dynamic extrusion shadows on hover
  const handleHeadlineMouseMove = useCallback((e) => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Center coordinates
    const cx = rect.width / 2;
    const cy = rect.height / 2;

    // Normalized coordinates (-1 to 1)
    const nx = Math.max(-1, Math.min(1, (x - cx) / cx));
    const ny = Math.max(-1, Math.min(1, (y - cy) / cy));

    // Dynamic 3D tilt angles
    const tiltX = -ny * 12; // deg
    const tiltY = nx * 14;  // deg

    // Directional shadow shifts opposing the cursor light source
    const sx = -nx * 5;
    const sy = -ny * 5;
    const bx = -nx * 3;
    const by = -ny * 3;

    if (headlineRef.current) {
      headlineRef.current.style.setProperty('--b-x', `${bx.toFixed(2)}px`);
      headlineRef.current.style.setProperty('--b-y', `${by.toFixed(2)}px`);
      headlineRef.current.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
      headlineRef.current.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
      headlineRef.current.style.setProperty('--mouse-x', `${Math.round(x)}px`);
      headlineRef.current.style.setProperty('--mouse-y', `${Math.round(y)}px`);
    }

    setMousePos({ x: `${Math.round(x)}px`, y: `${Math.round(y)}px` });
    setTilt({ x: `${tiltX.toFixed(2)}deg`, y: `${tiltY.toFixed(2)}deg` });
    setShadows({
      x1: `${(sx * 0.4).toFixed(2)}px`,
      y1: `${(sy * 0.4).toFixed(2)}px`,
      x2: `${(sx * 0.8).toFixed(2)}px`,
      y2: `${(sy * 0.8).toFixed(2)}px`,
      x3: `${(sx * 1.5).toFixed(2)}px`,
      y3: `${(sy * 1.5).toFixed(2)}px`,
    });
    setIs3dHovered(true);
  }, []);

  const handleHeadlineMouseEnter = useCallback((e) => {
    handleHeadlineMouseMove(e);
  }, [handleHeadlineMouseMove]);

  const handleHeadlineMouseLeave = useCallback(() => {
    setIs3dHovered(false);
    setTilt({ x: '0deg', y: '0deg' });
    setShadows({
      x1: '0px',
      y1: '0px',
      x2: '0px',
      y2: '0px',
      x3: '0px',
      y3: '0px',
    });
    if (headlineRef.current) {
      headlineRef.current.style.setProperty('--b-x', '0px');
      headlineRef.current.style.setProperty('--b-y', '0px');
      headlineRef.current.style.setProperty('--tilt-x', '0deg');
      headlineRef.current.style.setProperty('--tilt-y', '0deg');
    }
  }, []);

  const title = content?.title;
  // Format title: "Where sharp minds move <span class="accent-spot inline-block">meaningful work</span> forward."
  const renderedHeadline = useMemo(() => {
    const raw = (title || 'Where sharp minds move meaningful work forward.').replace(/\r\n/g, '\n');
    const match = raw.match(/(.*?)(meaningful[\s\n]+work)(.*)/s);
    if (match) {
      const [, before, accent, after] = match;
      return (
        <>
          <span className="spotlight-text">{before.replace(/\n/g, ' ')}</span>
          <span className="accent-spot inline-block" data-part="accent-spot">
            {accent.replace(/\n/g, ' ')}
          </span>
          <span className="spotlight-text">{after.replace(/\n/g, ' ')}</span>
        </>
      );
    }
    return <span className="spotlight-text">{raw}</span>;
  }, [title]);

  return (
    <section
      ref={heroRef}
      onMouseMove={handleHeroMouseMove}
      id="about"
      data-component="home-hero"
      aria-labelledby="home-title"
      className="relative flex items-center overflow-hidden pt-28 pb-16 lg:min-h-[100svh] lg:pt-24 lg:pb-10"
    >
      {/* Bespoke Interactive Catalyst Ember & Synapse Canvas */}
      <CatalystEmberCanvas className="z-0" />

      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-zinc-800/20 rounded-full blur-[120px] pointer-events-none -z-10" />

      {/* Background subtle grid pattern */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Hero Content */}
          <div data-part="content" className="lg:col-span-7 flex flex-col items-start text-left gap-8">
            <div className="sr-only">
              <span>{content.overline}</span>
              <p>{content.description}</p>
            </div>

            {/* Dynamic Mouse-Illuminated 3D Headline (Stitch Implementation + 3D Hover) */}
            <div
              ref={wrapperRef}
              onMouseEnter={handleHeadlineMouseEnter}
              onMouseMove={handleHeadlineMouseMove}
              onMouseLeave={handleHeadlineMouseLeave}
              className="spotlight-headline-wrapper w-full max-w-2xl"
            >
              <h1
                ref={headlineRef}
                id="home-title"
                className={`spotlight-headline font-['Syne',sans-serif] text-4xl sm:text-5xl lg:text-[56px] lg:leading-[64px] font-extrabold tracking-tight leading-[1.08] max-w-2xl cursor-crosshair relative select-none ${
                  is3dHovered ? 'is-3d-hovered' : ''
                }`}
                style={{
                  '--mouse-x': mousePos.x,
                  '--mouse-y': mousePos.y,
                  '--tilt-x': tilt.x,
                  '--tilt-y': tilt.y,
                  '--shadow-x1': shadows.x1,
                  '--shadow-y1': shadows.y1,
                  '--shadow-x2': shadows.x2,
                  '--shadow-y2': shadows.y2,
                  '--shadow-x3': shadows.x3,
                  '--shadow-y3': shadows.y3,
                  '--b-x': '0px',
                  '--b-y': '0px',
                }}
              >
                {renderedHeadline}
              </h1>
            </div>

            {/* CTA Buttons & Badges */}
            <div data-part="actions" className="flex flex-wrap items-center gap-4 sm:gap-6 pt-2">
              <button
                type="button"
                onClick={onExplorePillars}
                className="group inline-flex items-center gap-3 px-7 py-3.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-base transition-all duration-200 shadow-xl shadow-red-600/30 hover:shadow-red-600/50 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <span>{content.meetLabel}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </button>

              <div className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-zinc-900/80 border border-zinc-800 text-xs sm:text-sm font-mono tracking-wide text-zinc-300 backdrop-blur-sm">
                {content.badges.map((badge, i) => (
                  <React.Fragment key={badge}>
                    {i > 0 && <span className="text-zinc-600">•</span>}
                    <span>{badge}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Radar Logo Visual */}
          <div data-part="strategy-visual" className="lg:col-span-5 flex justify-center lg:justify-end">
            <RadarVisual />
          </div>
        </div>
      </div>
    </section>
  );
}
