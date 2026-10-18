import React, { useState } from 'react';
import {
  Terminal,
  Code,
  Megaphone,
  Award,
  TrendingUp,
  Landmark,
  Zap,
  Layers,
  LayoutGrid,
  Palette,
  Sparkles,
  GitBranch,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import SectionTitleUnderline from './SectionTitleUnderline.jsx';
import { useScrollReveal } from '../hooks/useScrollReveal.js';

const DOMAINS_DATA = [
  {
    id: 'web-arch',
    shortLabel: 'Web Dev',
    spineTitle: 'WEB DEV',
    title: 'Web Architecture',
    tagline: 'Scalable cloud systems, edge APIs, and high-velocity web platforms.',
    tags: ['Cloud Systems', 'Distributed Edge', 'API Mesh'],
    Icon: Terminal,
    SealIcon: Code,
  },
  {
    id: 'public-relations',
    shortLabel: 'Public Relations',
    spineTitle: 'PUBLIC RELATIONS',
    title: 'Public Relations',
    tagline: 'Institutional narrative, media strategy, and executive reputation.',
    tags: ['Media Wire', 'Brand Voice', 'Alliances'],
    Icon: Megaphone,
    SealIcon: Award,
  },
  {
    id: 'venture-finance',
    shortLabel: 'Finance',
    spineTitle: 'FINANCE',
    title: 'Venture Finance',
    tagline: 'Valuation modeling, capital strategy, and quantitative diligence.',
    tags: ['Valuation', 'Risk Models', 'Capital'],
    Icon: TrendingUp,
    SealIcon: Landmark,
  },
  {
    id: 'growth-marketing',
    shortLabel: 'Marketing',
    spineTitle: 'MARKETING',
    title: 'Growth Marketing',
    tagline: 'Full-funnel acquisition, market positioning, and growth loops.',
    tags: ['GTM Strategy', 'Funnels', 'Analytics'],
    Icon: TrendingUp,
    SealIcon: Zap,
  },
  {
    id: 'ui-ux-systems',
    shortLabel: 'UI / UX',
    spineTitle: 'UI / UX',
    title: 'UI/UX Systems',
    tagline: 'Human-centered design systems, atomic tokens, and friction audits.',
    tags: ['Design Tokens', 'Heuristics', 'Prototypes'],
    Icon: Layers,
    SealIcon: LayoutGrid,
  },
  {
    id: 'creative-studio',
    shortLabel: 'Creative',
    spineTitle: 'CREATIVE',
    title: 'Creative Studio',
    tagline: 'Visual identity systems, 3D motion craft, and editorial direction.',
    tags: ['Art Direction', 'Motion 3D', 'Brand Film'],
    Icon: Palette,
    SealIcon: Sparkles,
  },
  {
    id: 'operations',
    shortLabel: 'Operations',
    spineTitle: 'OPERATIONS',
    title: 'Operations',
    tagline: 'Syndicate governance, case sprint execution, and fellowship ops.',
    tags: ['Governance', 'Case Sprints', 'Logistics'],
    Icon: GitBranch,
    SealIcon: ShieldCheck,
  },
];

function RollerSpindle3D({ domain }) {
  const DomainIcon = domain.Icon;
  const SealIcon = domain.SealIcon;
  const numFacets = 16;
  const radius = 22;

  const facets = [];
  for (let i = 0; i < numFacets; i++) {
    const angle = (i / numFacets) * 360;
    const rad = (angle * Math.PI) / 180;
    const darkness = Math.max(0.08, Math.cos(rad));
    facets.push(
      <div
        key={i}
        className="cyl-facet"
        style={{
          transform: `rotateY(${angle}deg) translateZ(${radius}px)`,
          filter: `brightness(${0.38 + darkness * 0.72})`,
        }}
        aria-hidden="true"
      />
    );
  }

  return (
    <div className="scroll-roller-head" aria-hidden="true">
      {/* Dynamic Trailing Shadow onto unrolling paper */}
      <div className="roller-trailing-shadow" />

      {/* Top and Bottom Coils with Ember Glow Borders */}
      <div className="cyl-top-coil" />
      <div className="cyl-bot-coil" />

      {/* 3D Rotating Spindle Cylinder */}
      <div className="cylinder-spindle-3d">
        {facets}

        {/* Front Spine Face (NO NUMBERING) */}
        <div
          className="cyl-spine"
          style={{ transform: `translateZ(${radius + 2}px)` }}
        >
          {/* Top domain icon badge */}
          <div className="spine-badge">
            <DomainIcon className="w-4 h-4 text-[#f0d5ad]" />
          </div>

          {/* Vertical Domain Title in Syne */}
          <div className="flex-1 flex items-center justify-center py-3">
            <span className="spine-title-text">
              {domain.spineTitle}
            </span>
          </div>

          {/* Bottom Seal Medallion */}
          <div className="spine-seal">
            <SealIcon className="w-3.5 h-3.5 text-[#fbe1b3]" />
          </div>
        </div>

        {/* Opposite Face (at 180deg) for complete visual continuity during 540deg roll */}
        <div
          className="cyl-spine"
          style={{
            transform: `rotateY(180deg) translateZ(${radius + 2}px)`,
            opacity: 0.85,
          }}
        >
          <div className="spine-badge">
            <DomainIcon className="w-4 h-4 text-[#f0d5ad]" />
          </div>
          <div className="flex-1 flex items-center justify-center py-3">
            <span className="spine-title-text">
              {domain.spineTitle}
            </span>
          </div>
          <div className="spine-seal">
            <SealIcon className="w-3.5 h-3.5 text-[#fbe1b3]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StrategicDomainsAccordion({ onOpenJoin }) {
  const [activeIdx, setActiveIdx] = useState(4);
  const [headerRef, headerInView] = useScrollReveal({ threshold: 0.1 });
  const [stageRef, stageInView] = useScrollReveal({ threshold: 0.08 });

  return (
    <section
      id="domains-section"
      data-component="strategic-domains"
      aria-labelledby="domains-heading"
      className="relative min-h-[100svh] flex flex-col justify-center py-6 sm:py-8 lg:py-10 bg-[#09090b] border-t border-zinc-900/90 overflow-hidden"
    >
      {/* SVG filter for organic rim ember warp */}
      <svg className="absolute pointer-events-none" width="0" height="0" aria-hidden="true">
        <defs>
          <filter id="ember-edge-warp" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.045 0.06" numOctaves="3" seed="14" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* Atmospheric lighting */}
      <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-red-600/5 rounded-full blur-[170px] pointer-events-none" />
      <div className="absolute top-1/4 right-10 w-[450px] h-[450px] bg-amber-600/5 rounded-full blur-[150px] pointer-events-none" />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex flex-col justify-center w-full">
        {/* Section Header */}
        <div
          ref={headerRef}
          className={`flex flex-col md:flex-row md:items-center justify-between mb-8 gap-6 border-b border-zinc-800/70 pb-6 scroll-reveal ${
            headerInView ? 'is-revealed' : ''
          }`}
        >
          <div>
            <h2
              id="domains-heading"
              className="section-title text-2xl sm:text-3xl lg:text-4xl"
            >
              Strategic Domains <span className="text-zinc-600 font-light mx-2">•</span> <span className="section-title-accent whitespace-nowrap">Core Capabilities</span>
            </h2>
            <SectionTitleUnderline />
          </div>
          {/* Quick Unroll Pill Navigation */}
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Domain quick navigation">
              {DOMAINS_DATA.map((d, i) => (
                <button
                  key={d.id}
                  role="tab"
                  aria-selected={i === activeIdx}
                  onClick={() => setActiveIdx(i)}
                  className={`px-2.5 py-1 text-xs rounded-full font-mono transition-all duration-200 cursor-pointer ${
                    i === activeIdx
                      ? 'border border-red-500/80 bg-red-600/25 text-red-200 shadow-[0_0_12px_rgba(255,46,46,0.35)] font-semibold'
                      : 'border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  {d.shortLabel}
                </button>
              ))}
            </div>
        </div>

        {/* Main Scroll Accordion Stage */}
        <div
          ref={stageRef}
          className={`relative z-10 w-full flex items-stretch gap-3 lg:gap-3.5 h-[520px] min-h-[520px] overflow-x-auto pb-2 scrollbar-none scroll-reveal ${
            stageInView ? 'is-revealed' : ''
          }`}
        >
          {DOMAINS_DATA.map((domain, idx) => {
            const isActive = idx === activeIdx;
            const DomainIcon = domain.Icon;

            return (
              <div
                key={domain.id}
                data-domain-card={domain.id}
                data-active={isActive ? 'true' : 'false'}
                className="scroll-item group"
                role="button"
                tabIndex={0}
                aria-label={`Unroll ${domain.title}`}
                aria-expanded={isActive}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => setActiveIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveIdx(idx);
                  }
                }}
              >
                {/* 1. Left Anchoring Seam: Gives physical anchor context to the unrolling sheet */}
                <div className="left-scroll-anchor" aria-hidden="true" />

                {/* 2. OPEN STATE: Unrolled Charred Parchment Sheet with Minimalist Content */}
                <div className="open-scroll-layer">
                  <div className="open-scroll-asset min-w-[340px] sm:min-w-[420px] w-full h-full flex flex-col justify-between p-7 sm:p-9 lg:p-11 pr-14 sm:pr-16 lg:pr-20">
                    <div className="parchment-cloud-texture absolute inset-0" />
                    <div className="open-scroll-ember-rim" />

                    {/* Watermark Icon */}
                    <div className="pointer-events-none absolute right-12 bottom-8 opacity-[0.06] text-[#2b1508]">
                      <DomainIcon className="w-44 h-44" />
                    </div>

                    {/* Minimalist Top Header (NO NUMBERING) */}
                    <div className="relative z-30 flex items-center justify-between">
                      <span className="px-3 py-1 rounded bg-[#210f07]/90 border border-[#6e3b22]/70 font-mono text-[11px] text-[#f7dfc0] font-bold tracking-widest uppercase shadow-sm">
                        Domain Codex
                      </span>
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#7a0909] to-[#240303] border border-[#ff6b5b]/45 flex items-center justify-center shadow-[0_3px_12px_rgba(0,0,0,0.6),0_0_14px_rgba(255,46,46,0.3)]">
                        <DomainIcon className="w-5 h-5 text-[#fbe1b3]" />
                      </div>
                    </div>

                    {/* Minimalist Middle Focus */}
                    <div className="relative z-30 my-auto py-3 max-w-lg">
                      <h3 className="font-syne text-2xl sm:text-3xl lg:text-[38px] font-extrabold text-[#1a0c05] tracking-tight leading-[1.08] drop-shadow-[0_1px_1px_rgba(255,235,205,0.4)]">
                        {domain.title}
                      </h3>
                      <p className="font-sans text-xs sm:text-sm font-medium text-[#361d0e] mt-2.5 leading-relaxed">
                        {domain.tagline}
                      </p>
                      <div className="flex items-center gap-2 mt-4 flex-wrap">
                        {domain.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-0.5 rounded-full bg-[#241209]/90 border border-[#5e341c] text-[#f5dfc0] font-mono text-[11px] tracking-wider shadow-sm"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Minimalist Bottom Footer */}
                    <div className="relative z-30 flex items-center justify-end pt-3 border-t border-[#4d2b16]/35">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onOpenJoin) onOpenJoin();
                        }}
                        className="px-5 py-2 rounded-full bg-gradient-to-r from-[#8f0b0b] to-[#c91818] hover:from-[#a80f0f] hover:to-[#e02424] text-[#fdf1dc] font-mono text-xs font-bold tracking-wider transition-all shadow-[0_4px_14px_rgba(0,0,0,0.5),0_0_16px_rgba(255,46,46,0.35)] border border-[#ff8070]/40 flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Explore</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* 3. 3D Traveling Rotating Roller Spindle */}
                <RollerSpindle3D domain={domain} />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
