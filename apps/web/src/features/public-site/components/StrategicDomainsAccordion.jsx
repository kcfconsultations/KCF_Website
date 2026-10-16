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

const DOMAINS_DATA = [
  {
    num: '01',
    shortLabel: '01 Web',
    spineTitle: 'WEB DEV',
    title: 'Web Architecture',
    tagline: 'Scalable cloud systems, edge APIs, and high-velocity web platforms.',
    tags: ['Cloud Systems', 'Distributed Edge', 'API Mesh'],
    Icon: Terminal,
    SealIcon: Code,
  },
  {
    num: '02',
    shortLabel: '02 PR',
    spineTitle: 'PUBLIC RELATIONS',
    title: 'Public Relations',
    tagline: 'Institutional narrative, media strategy, and executive reputation.',
    tags: ['Media Wire', 'Brand Voice', 'Alliances'],
    Icon: Megaphone,
    SealIcon: Award,
  },
  {
    num: '03',
    shortLabel: '03 Finance',
    spineTitle: 'FINANCE',
    title: 'Venture Finance',
    tagline: 'Valuation modeling, capital strategy, and quantitative diligence.',
    tags: ['Valuation', 'Risk Models', 'Capital'],
    Icon: TrendingUp,
    SealIcon: Landmark,
  },
  {
    num: '04',
    shortLabel: '04 Marketing',
    spineTitle: 'MARKETING',
    title: 'Growth Marketing',
    tagline: 'Full-funnel acquisition, market positioning, and growth loops.',
    tags: ['GTM Strategy', 'Funnels', 'Analytics'],
    Icon: TrendingUp,
    SealIcon: Zap,
  },
  {
    num: '05',
    shortLabel: '05 UI/UX',
    spineTitle: 'UI / UX DESIGN',
    title: 'UI/UX Systems',
    tagline: 'Human-centered design systems, atomic tokens, and friction audits.',
    tags: ['Design Tokens', 'Heuristics', 'Prototypes'],
    Icon: Layers,
    SealIcon: LayoutGrid,
  },
  {
    num: '06',
    shortLabel: '06 Creative',
    spineTitle: 'CREATIVE',
    title: 'Creative Studio',
    tagline: 'Visual identity systems, 3D motion craft, and editorial direction.',
    tags: ['Art Direction', 'Motion 3D', 'Brand Film'],
    Icon: Palette,
    SealIcon: Sparkles,
  },
  {
    num: '07',
    shortLabel: '07 Ops',
    spineTitle: 'OPERATIONS',
    title: 'Operations',
    tagline: 'Syndicate governance, case sprint execution, and fellowship ops.',
    tags: ['Governance', 'Case Sprints', 'Logistics'],
    Icon: GitBranch,
    SealIcon: ShieldCheck,
  },
];

function ClosedScrollSvg({ seed }) {
  return (
    <svg
      viewBox="0 0 120 620"
      preserveAspectRatio="none"
      className="w-full h-full absolute inset-0 z-10 pointer-events-none overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`cylBodyGrad${seed}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4a3018" />
          <stop offset="9%" stopColor="#78532b" />
          <stop offset="20%" stopColor="#b08852" />
          <stop offset="33%" stopColor="#d8b67d" />
          <stop offset="42%" stopColor="#e9cb94" />
          <stop offset="50%" stopColor="#dfc089" />
          <stop offset="63%" stopColor="#c39c62" />
          <stop offset="77%" stopColor="#966f3d" />
          <stop offset="89%" stopColor="#644321" />
          <stop offset="97%" stopColor="#39210f" />
          <stop offset="100%" stopColor="#221206" />
        </linearGradient>
        <linearGradient id={`coilGradBack${seed}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3d2410" />
          <stop offset="30%" stopColor="#8f6836" />
          <stop offset="58%" stopColor="#c8a36b" />
          <stop offset="82%" stopColor="#755227" />
          <stop offset="100%" stopColor="#2b1608" />
        </linearGradient>
        <linearGradient id={`coilGradMid${seed}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4d3118" />
          <stop offset="26%" stopColor="#b89158" />
          <stop offset="48%" stopColor="#e2c28a" />
          <stop offset="74%" stopColor="#946d3b" />
          <stop offset="100%" stopColor="#331c0b" />
        </linearGradient>
        <linearGradient id={`botCoilGrad${seed}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3d2410" />
          <stop offset="25%" stopColor="#8c6736" />
          <stop offset="46%" stopColor="#d4b178" />
          <stop offset="72%" stopColor="#876234" />
          <stop offset="100%" stopColor="#2b1709" />
        </linearGradient>
        <linearGradient id={`botCoilShadow${seed}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1c0b04" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#3d1d0b" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#3d1d0b" stopOpacity="0.0" />
        </linearGradient>
        <radialGradient id={`sootUpperRight${seed}`} cx="88%" cy="13%" r="24%">
          <stop offset="0%" stopColor="#180903" stopOpacity="0.78" />
          <stop offset="55%" stopColor="#3a1909" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#3a1909" stopOpacity="0.0" />
        </radialGradient>
        <radialGradient id={`sootLowerRight${seed}`} cx="85%" cy="88%" r="24%">
          <stop offset="0%" stopColor="#180903" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#3a1909" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#3a1909" stopOpacity="0.0" />
        </radialGradient>
      </defs>

      {/* A. TOP TELESCOPING SPIRAL COIL */}
      <path d="M 0,19 Q 9,12 20,13 L 20,26 L 0,26 Z" fill="#2b1608" />
      <path d="M 96,13 Q 110,12 120,20 L 120,26 L 96,26 Z" fill="#241206" />

      <path d="M 16,28 L 16,9 C 28,4 48,4 66,5 C 78,6 88,3 95,2 L 95,28 Z" fill={`url(#coilGradBack${seed})`} />
      <path d="M 18,9 C 34,16 66,17 93,4 C 76,19 36,20 18,9 Z" fill="#140703" opacity="0.92" />
      <path d="M 16,9 C 28,4 48,4 66,5 C 78,6 88,3 95,2" fill="none" stroke="#140502" strokeWidth="2.0" strokeLinecap="round" />
      <path d="M 60,5 C 74,5.5 86,3 94,2.2" fill="none" stroke="#ff3b14" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M 72,4.5 C 82,3.5 89,2.8 93,2.3" fill="none" stroke="#ffae22" strokeWidth="0.9" strokeLinecap="round" />

      <path d="M 16,28 L 16,10 C 28,17 50,18 70,14 C 82,12 92,11 99,14 L 99,28 Z" fill={`url(#coilGradMid${seed})`} />
      <path d="M 6,19 C 34,27 84,27 114,19 L 114,27 L 6,27 Z" fill="#1c0b04" opacity="0.72" />
      <path d="M 16,10 C 28,17 50,18 70,14 C 82,12 92,11 99,14" fill="none" stroke="#1a0803" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M 76,13 C 86,11.5 93,12 98,13.8" fill="none" stroke="#ff4518" strokeWidth="1.2" strokeLinecap="round" />

      {/* B. BOTTOM PROTRUDING INNER COIL */}
      <path d="M 16,585 L 16,611 C 32,605 52,606 72,610 C 82,612 90,613 96,612 L 96,585 Z" fill={`url(#botCoilGrad${seed})`} />
      <path d="M 16,585 L 96,585 L 96,612 C 90,613 82,612 72,610 C 52,606 32,605 16,611 Z" fill={`url(#botCoilShadow${seed})`} />
      <path d="M 16,611 Q 22,607 28,607 L 16,603 Z" fill="#160803" opacity="0.8" />
      <path d="M 16,611 C 32,605 52,606 72,610 C 82,612 90,613 96,612" fill="none" stroke="#140502" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M 58,607.5 C 72,610 84,612.5 95,612" fill="none" stroke="#ff4518" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M 68,609.2 C 78,611.2 86,612.2 92,612" fill="none" stroke="#ffae22" strokeWidth="1.0" strokeLinecap="round" />

      {/* C. MAIN CONTINUOUS 3D PARCHMENT CYLINDER BODY */}
      <path
        d="M 0,19 C 12,24 24,26 36,22 C 50,18 62,28 76,26 C 92,23 106,16 120,20 L 120,598 C 104,596 90,600 76,596 C 62,591 52,588 38,594 C 22,600 10,597 0,599 Z"
        fill={`url(#cylBodyGrad${seed})`}
      />
      <path
        d="M 0,19 C 12,24 24,26 36,22 C 50,18 62,28 76,26 C 92,23 106,16 120,20 L 120,598 C 104,596 90,600 76,596 C 62,591 52,588 38,594 C 22,600 10,597 0,599 Z"
        fill={`url(#sootUpperRight${seed})`}
      />
      <path
        d="M 0,19 C 12,24 24,26 36,22 C 50,18 62,28 76,26 C 92,23 106,16 120,20 L 120,598 C 104,596 90,600 76,596 C 62,591 52,588 38,594 C 22,600 10,597 0,599 Z"
        fill={`url(#sootLowerRight${seed})`}
      />

      {/* D. WAVY BURNED & GLOWING EMBER LIPS ON MAIN CYLINDER */}
      <path d="M 0,21.5 C 12,26.5 24,28.5 36,24.5 C 50,20.5 62,30.5 76,28.5 C 92,25.5 106,18.5 120,22.5" fill="none" stroke="#2d1207" strokeWidth="4.5" opacity="0.68" />
      <path d="M 0,19 C 12,24 24,26 36,22 C 50,18 62,28 76,26 C 92,23 106,16 120,20" fill="none" stroke="#120402" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M 8,21.8 C 16,24.5 24,25.8 33,22.8" fill="none" stroke="#ff3814" strokeWidth="2.0" strokeLinecap="round" />
      <path d="M 14,23.5 C 19,24.8 24,25.2 28,24.2" fill="none" stroke="#ffae22" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M 56,22.5 C 64,27.2 74,27 88,22.2" fill="none" stroke="#ff2e2e" strokeWidth="2.0" strokeLinecap="round" />
      <path d="M 64,25.5 C 70,27 76,26.2 82,24" fill="none" stroke="#ff9e22" strokeWidth="1.0" strokeLinecap="round" />
      <path d="M 96,19.2 C 105,17 112,17.8 119,19.8" fill="none" stroke="#ff5518" strokeWidth="1.5" strokeLinecap="round" />

      <path d="M 0,596.5 C 10,594.5 22,597.5 38,591.5 C 52,585.5 62,588.5 76,593.5 C 90,597.5 104,593.5 120,595.5" fill="none" stroke="#2d1207" strokeWidth="4.5" opacity="0.68" />
      <path d="M 0,599 C 10,597 22,600 38,594 C 52,588 62,591 76,596 C 90,600 104,596 120,598" fill="none" stroke="#120402" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M 2,598.8 C 12,597.2 22,599.5 34,595.5" fill="none" stroke="#ff2e2e" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M 50,589.5 C 62,590.5 74,596 92,598.5" fill="none" stroke="#ff4518" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M 58,590.5 C 68,593 76,596 84,597.5" fill="none" stroke="#ffae22" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

export default function StrategicDomainsAccordion({ onOpenJoin }) {
  const [activeIdx, setActiveIdx] = useState(4);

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
        <div className="mb-4 pb-2 border-b border-zinc-800/80">
          <h2 id="domains-heading" className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight font-heading">
            Our Domains
          </h2>
        </div>

        {/* Main Scroll Accordion Stage */}
        <div className="relative z-10 w-full flex items-stretch gap-3 lg:gap-3.5 h-[520px] min-h-[520px] overflow-x-auto pb-2 scrollbar-none">
          {DOMAINS_DATA.map((domain, idx) => {
            const isActive = idx === activeIdx;
            const DomainIcon = domain.Icon;
            const SealIcon = domain.SealIcon;

            return (
              <div
                key={domain.num}
                data-domain-card={domain.num}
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

                    {/* Minimalist Top Header */}
                    <div className="relative z-30 flex items-center justify-between">
                      <span className="px-3 py-1 rounded bg-[#210f07]/90 border border-[#6e3b22]/70 font-mono text-xs text-[#f7dfc0] font-bold tracking-widest shadow-sm">
                        {domain.num}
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

                {/* 3. THE PERSISTENT TRAVELING ROLLER HEAD (rolls from left to right as spindle) */}
                <div className="scroll-roller-head" aria-hidden={isActive ? 'true' : 'false'}>
                  {/* Dynamic Trailing Shadow onto unrolling paper */}
                  <div className="roller-trailing-shadow" />

                  {/* Optical rotation sheen sweep */}
                  <div className="roller-sheen-overlay" />

                  {/* 3D Cylinder SVG */}
                  <div className="roller-cylinder-asset">
                    <ClosedScrollSvg seed={domain.num} />
                  </div>

                  {/* Closed Cylinder Spine Content (title & seal) */}
                  <div className="roller-spine-content">
                    <div className="relative z-20 flex flex-col items-center gap-1.5">
                      <span className="font-mono text-[11px] text-[#f5dfc0] font-bold px-2 py-0.5 rounded bg-[#211108]/90 border border-[#6e4526]/70 shadow-sm">
                        {domain.num}
                      </span>
                      <div className="w-7 h-7 rounded-full bg-[#241208]/85 border border-[#7c4f2b]/60 flex items-center justify-center text-[#f0d5ad] shadow-inner">
                        <DomainIcon className="w-3.5 h-3.5" />
                      </div>
                    </div>

                    <div className="relative z-20 flex-1 flex items-center justify-center py-3">
                      <span
                        className="font-syne text-[15px] sm:text-[16px] text-[#211006] uppercase tracking-[0.22em] font-extrabold whitespace-nowrap drop-shadow-[0_1px_1px_rgba(255,235,200,0.45)] group-hover:text-[#7a0909] transition-colors"
                        style={{
                          writingMode: 'vertical-rl',
                          transform: 'rotate(180deg)',
                        }}
                      >
                        {domain.spineTitle}
                      </span>
                    </div>

                    <div className="relative z-20 flex items-center justify-center">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#8c0d0d] via-[#520404] to-[#240202] flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.75),0_0_10px_rgba(255,46,46,0.35)] border border-[#ff8e8e]/35">
                        <SealIcon className="w-3.5 h-3.5 text-[#fbe1b3]" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
