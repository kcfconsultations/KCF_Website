import React from 'react';
import { Briefcase, Layers, TrendingUp, Award, Users, CheckCircle2, ArrowRight } from 'lucide-react';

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
  return (
    <div
      data-part="about-machine"
      className="relative min-h-[100svh] flex flex-col justify-center py-6 sm:py-8 lg:py-10 border-b border-zinc-900/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
        {/* Window Eyebrow */}
        <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-zinc-900">
          <span className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_#ff2e2e]" />
          <span className="text-xs font-mono font-bold tracking-[0.2em] text-red-500 uppercase">
            Advisory Model
          </span>
          <span className="text-zinc-700">•</span>
          <span className="font-mono text-xs text-zinc-400">Proof of Work</span>
          <h3 className="sr-only">KCF Advisory Model and Proof of Work</h3>
        </div>

        {/* 4 Hard Metrics Banner */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-5 sm:mb-6">
          {METRICS.map((metric, idx) => {
            const MetricIcon = metric.Icon;
            return (
              <div
                key={idx}
                className="p-3.5 sm:p-4 rounded-xl bg-[#0c0c11] border border-zinc-800/90 flex flex-col justify-between hover:border-red-500/40 transition-colors shadow-lg group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl sm:text-3xl font-black text-white font-heading tracking-tight group-hover:text-red-400 transition-colors">
                    {metric.value}
                  </span>
                  <div className="w-7 h-7 rounded-lg bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-400">
                    <MetricIcon className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div>
                  <div className="text-[11px] sm:text-xs font-mono font-bold text-red-500 uppercase tracking-wider mb-0.5">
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-stretch">
          {WINGS.map((wing, idx) => {
            const WingIcon = wing.Icon;
            return (
              <div
                key={idx}
                className="p-5 sm:p-6 rounded-2xl bg-[#0c0c11] border border-zinc-800/90 flex flex-col justify-between relative overflow-hidden group shadow-xl hover:border-red-500/40 transition-all"
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[11px] font-mono font-bold text-red-400 uppercase tracking-wider">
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-mono font-bold text-zinc-200 hover:text-white transition-all cursor-pointer"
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
