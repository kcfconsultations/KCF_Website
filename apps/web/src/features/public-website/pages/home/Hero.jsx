import { useContent } from '../../content/ContentProvider.jsx';
import React from 'react';
import { ArrowRight } from 'lucide-react';
import RadarVisual from './RadarVisual.jsx';
import CatalystEmberCanvas from '../../components/CatalystEmberCanvas.jsx';
import './hero.css';

export default function Hero({ onExplorePillars }) {
  const content = useContent('home');
  const title = (content.title || 'Where sharp minds move meaningful work forward.').replace(/\s+/g, ' ').trim();
  const signature = title.match(/^(Where sharp) (minds move) (meaningful) (work) (forward\.?)$/i);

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

            <h1 id="home-title"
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
