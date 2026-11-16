import React from 'react';
import { Briefcase, Layers, TrendingUp, Award, Users, CheckCircle2, ArrowRight } from 'lucide-react';
import SectionTitleUnderline from '../../components/SectionTitleUnderline.jsx';
import { useScrollReveal } from '../../hooks/useScrollReveal.js';

const METRICS = [
  {
    value: '40+',
    label: 'Client Engagements',
    subtext: 'High-stakes corporate, startup & social advisory sprints',
    Icon: Briefcase,
  },
  {
    value: '15+',
    label: 'Podium Trophies',
    subtext: 'Top finishes across premier national case circuits',
    Icon: Award,
  },
  {
    value: '< 6%',
    label: 'Cohort Selectivity',
    subtext: 'Multi-stage case interviews & analytical filters',
    Icon: Users,
  },
  {
    value: '100%',
    label: 'Student-Governed',
    subtext: 'Autonomous peer-to-peer meritocratic culture',
    Icon: TrendingUp,
  },
];

const WINGS = [
  {
    title: 'The Client Advisory Desk',
    desc: 'Deploying high-velocity advisory squads to tackle existential strategic bottlenecks for venture-backed startups, MSMEs, and institutional partners.',
    Icon: Briefcase,
    capabilities: [
      'Zero-to-one Go-To-Market (GTM) expansion playbooks',
      'Defensible revenue moat & unit-economic turnarounds',
      'Pricing elasticity & primary customer journey audits',
      'C-suite executive slide decks & investor diligence',
    ],
  },
  {
    title: 'The Strategy Foundry',
    desc: 'The rigorous training machinery that transforms ambitious undergraduates into structured management consulting analysts through intense pressure-testing.',
    Icon: Layers,
    capabilities: [
      '6-Week foundational consulting bootcamp & MECE trees',
      'Weekly 24-to-72 hour case war-rooms & mock boardrooms',
      'Three-statement financial valuation & sensitivity models',
      '1-on-1 mentorship by alumni in MBB, Big 4 & venture capital',
    ],
  },
];

export default function AboutMachineWindow({ onOpenJoin }) {
  const [headerRef, headerInView] = useScrollReveal({ threshold: 0.1 });
  const [metricsRef, metricsInView] = useScrollReveal({ threshold: 0.1 });
  const [wingsRef, wingsInView] = useScrollReveal({ threshold: 0.1 });

  return (
    <div
      data-part="about-machine"
      className="relative min-h-[100svh] flex flex-col justify-center py-6 sm:py-8 lg:py-10 border-b border-zinc-900/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
        {/* Section Header */}
        <div
          ref={headerRef}
          className={`mb-8 border-b border-zinc-800/70 pb-6 scroll-reveal ${
            headerInView ? 'is-revealed' : ''
          }`}
        >
          <h2 className="section-title text-2xl sm:text-3xl lg:text-4xl">
            The Advisory Machine <span className="text-zinc-600 font-light mx-2">•</span> <span className="section-title-accent whitespace-nowrap">Proof of Work</span>
          </h2>
          <h3 className="sr-only">KCF Advisory Model and Proof of Work</h3>
          <SectionTitleUnderline />
        </div>

        {/* 4 Hard Metrics Banner */}
        <div
          ref={metricsRef}
          className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-5 sm:mb-6"
        >
          {METRICS.map((metric, idx) => {
            const MetricIcon = metric.Icon;
            return (
              <div
                key={idx}
                className={`p-3.5 sm:p-4 rounded-xl bg-[#0c0c11] border border-zinc-800/90 flex flex-col justify-between hover:border-red-500/40 transition-colors shadow-lg group scroll-reveal-scale stagger-${
                  idx + 1
                } ${metricsInView ? 'is-revealed' : ''}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl sm:text-3xl font-semibold text-white font-heading tracking-tight group-hover:text-red-400 transition-colors">
                    {metric.value}
                  </span>
                  <div className="w-7 h-7 rounded-lg bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-400">
                    <MetricIcon className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div>
                  <div className="text-[11px] sm:text-xs public-label font-bold text-public-muted uppercase tracking-wider mb-0.5">
                    {metric.label}
                  </div>
                  <p className="text-[11px] text-zinc-400 font-normal leading-snug">
                    {metric.subtext}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dual Wings: Advisory Desk vs Strategy Foundry */}
        <div
          ref={wingsRef}
          className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-stretch"
        >
          {WINGS.map((wing, idx) => {
            const WingIcon = wing.Icon;
            return (
              <div
                key={idx}
                className={`p-5 sm:p-6 rounded-2xl bg-[#0c0c11] border border-zinc-800/90 flex flex-col justify-between relative overflow-hidden group shadow-xl hover:border-red-500/40 transition-all scroll-reveal stagger-${
                  idx + 1
                } ${wingsInView ? 'is-revealed' : ''}`}
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[11px] public-label font-bold text-public-muted uppercase tracking-wider">
                      Wing {idx === 0 ? '01' : '02'}
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300">
                      <WingIcon className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <h4 className="text-base sm:text-lg font-bold text-white font-heading mb-1.5">
                    {wing.title}
                  </h4>

                  <p className="text-xs text-zinc-300 font-normal leading-relaxed mb-3">
                    {wing.desc}
                  </p>

                  <div className="space-y-1.5 pt-2.5 border-t border-zinc-800/80 mb-3">
                    {wing.capabilities.map((cap, cIdx) => (
                      <div key={cIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                        <span className="text-xs text-zinc-300 font-medium">
                          {cap}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="relative z-10 pt-3 border-t border-zinc-800/60 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={onOpenJoin}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs public-label font-bold text-zinc-200 hover:text-white transition-all cursor-pointer"
                  >
                    <span>Engage Squad</span>
                    <ArrowRight className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
