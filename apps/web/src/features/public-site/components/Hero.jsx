import { useContent } from '../content/ContentProvider.jsx';
import React, { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import RadarVisual from './RadarVisual.jsx';
import CatalystEmberCanvas from './CatalystEmberCanvas.jsx';

export default function Hero({ onExplorePillars }) {
  const content = useContent('home');
  const taglineRef = useRef(null);
  const [glowState, setGlowState] = useState({ x: '62%', y: '60%', isHovered: false });

  const handleMouseMove = (e) => {
    if (!taglineRef.current) return;
    const rect = taglineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setGlowState({
      x: `${x}px`,
      y: `${y}px`,
      isHovered: true,
    });
  };

  const handleMouseLeave = () => {
    setGlowState((prev) => ({
      ...prev,
      isHovered: false,
    }));
  };

  return (
    <section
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
            {/* Dynamic Mouse-Illuminated Headline (Stitch Implementation) */}
            <div
              ref={taglineRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              className="dynamic-tagline w-full max-w-2xl"
              style={{
                '--glow-x': glowState.x,
                '--glow-y': glowState.y,
                '--glow-opacity': glowState.isHovered ? 1 : 0,
                '--halo-opacity': glowState.isHovered ? 0.8 : 0,
              }}
            >
              <h1
                id="home-title"
                className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] relative"
              >
                <span className="tagline-halo" aria-hidden="true" />
                <span className="tagline-base whitespace-pre-line">{content.title}</span>
                <span className="tagline-glow whitespace-pre-line" aria-hidden="true">
                  {content.title}
                </span>
              </h1>
            </div>

            {/* CTA Buttons & Badges */}
            <div data-part="actions" className="flex flex-wrap items-center gap-4 sm:gap-6 pt-2">
              {/* Primary Red Button: Meet KCF -> */}
              <button
                onClick={onExplorePillars}
                className="group inline-flex items-center gap-3 px-7 py-3.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-base transition-all duration-200 shadow-xl shadow-red-600/30 hover:shadow-red-600/50 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <span>{content.meetLabel}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </button>

              {/* Status / Tag Pill */}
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
