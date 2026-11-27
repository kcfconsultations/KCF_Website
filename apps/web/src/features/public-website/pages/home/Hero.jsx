import { useContent } from '../../content/ContentProvider.jsx';
import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import RadarVisual from './RadarVisual.jsx';
import CatalystEmberCanvas from '../../components/CatalystEmberCanvas.jsx';
import './hero.css';

export default function Hero({ onExplorePillars }) {
  const content = useContent('home');
  const title = (content.title || 'Where sharp minds move meaningful work forward.').replace(/\s+/g, ' ').trim();
  const signature = title.match(/^(Where sharp) (minds move) (meaningful) (work) (forward\.?)$/i);
  const headlineRef = useRef(null);
  const frameRef = useRef(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const moveHeadlineLight = (event) => {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    };
    if (frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      const headline = headlineRef.current;
      if (!headline) return;
      const { x, y } = pointerRef.current;
      headline.style.setProperty('--hero-light-x', `${(x * 100).toFixed(1)}%`);
      headline.style.setProperty('--hero-light-y', `${(y * 100).toFixed(1)}%`);
      headline.style.setProperty('--hero-tilt-x', `${((0.5 - y) * 4).toFixed(2)}deg`);
      headline.style.setProperty('--hero-tilt-y', `${((x - 0.5) * 5).toFixed(2)}deg`);
      headline.dataset.pointerActive = 'true';
    });
  };

  const resetHeadlineLight = () => {
    cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    const headline = headlineRef.current;
    if (!headline) return;
    headline.dataset.pointerActive = 'false';
    ['--hero-light-x', '--hero-light-y', '--hero-tilt-x', '--hero-tilt-y']
      .forEach((property) => headline.style.removeProperty(property));
  };
  return (
    <section
      id="about"
      data-component="home-hero"
      aria-labelledby="home-title"
      className="home-hero relative overflow-hidden"
    >
      {/* Bespoke Interactive Catalyst Ember & Synapse Canvas */}
      <CatalystEmberCanvas className="z-0" />

      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-zinc-800/20 rounded-full blur-[120px] pointer-events-none -z-10" />

      {/* Background subtle grid pattern */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none -z-10" />

      <div className="home-hero-container relative z-10">
        <div className="home-hero-grid">
          {/* Left Column: Hero Content */}
          <div data-part="content" className="home-hero-content">
            <div className="sr-only">
              <span>{content.overline}</span>
              <p>{content.description}</p>
            </div>

            <h1 ref={headlineRef} id="home-title"
              onPointerMove={moveHeadlineLight} onPointerLeave={resetHeadlineLight} onPointerCancel={resetHeadlineLight}
              className={`home-hero-title${signature ? ' home-hero-title-signature' : ''}`}>
              {signature ? signature.slice(1).map((line, index) => (
                <React.Fragment key={index}>
                  {index > 0 && ' '}
                  <span className={index === 2 || index === 3 ? 'home-hero-line home-hero-emphasis' : 'home-hero-line'}>{line}</span>
                </React.Fragment>
              )) : <span className="home-hero-line">{title}</span>}
            </h1>

            {/* CTA Buttons & Badges */}
            <div data-part="actions" className="home-hero-actions">
              <button
                type="button"
                onClick={onExplorePillars}
                className="group inline-flex items-center gap-3 px-7 py-3.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-base transition-all duration-200 shadow-xl shadow-red-600/30 hover:shadow-red-600/50 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <span>{content.meetLabel}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </button>

              <div className="home-hero-metadata">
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
          <div data-part="strategy-visual" className="home-hero-visual">
            <RadarVisual />
          </div>
        </div>
      </div>
    </section>
  );
}
