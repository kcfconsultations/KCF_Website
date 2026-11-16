import React, { useState } from 'react';
import { ShieldCheck, Zap, Award, ArrowUpRight } from 'lucide-react';
import SectionTitleUnderline from '../../components/SectionTitleUnderline.jsx';
import { useScrollReveal } from '../../hooks/useScrollReveal.js';

const TENETS = [
  {
    id: '01',
    title: 'First-Principles Rigor',
    desc: 'Zero recycled buzzwords. Every business recommendation, market sizing, and valuation model is engineered from bedrock unit economics and forensic issue trees.',
    Icon: ShieldCheck,
  },
  {
    id: '02',
    title: '72-Hour Sprint Velocity',
    desc: 'Strategy war-rooms structured under intense hackathon cadence. Rapid hypothesis formulation, primary market research, and high-conviction executive decks.',
    Icon: Zap,
  },
  {
    id: '03',
    title: 'Autonomous Meritocracy',
    desc: '100% student-governed with an apprentice-to-principal progression model. Merit dictates mandate, and proven outcomes dictate leadership authority.',
    Icon: Award,
  },
];

export default function AboutCharterWindow({ onOpenJoin }) {
  const [activeTenet, setActiveTenet] = useState(0);
  const [headerRef, headerInView] = useScrollReveal({ threshold: 0.1 });
  const [contentRef, contentInView] = useScrollReveal({ threshold: 0.1 });

  return (
    <div
      data-part="about-charter"
      className="relative min-h-[100svh] flex flex-col justify-center py-6 sm:py-8 lg:py-10 border-b border-zinc-900/80 scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10 flex flex-col justify-center">
        {/* Section Header */}
        <div
          ref={headerRef}
          className={`mb-8 border-b border-zinc-800/70 pb-6 scroll-reveal ${
            headerInView ? 'is-revealed' : ''
          }`}
        >
          <h2
            id="about-title"
            className="section-title text-2xl sm:text-3xl lg:text-4xl"
          >
            About KCF <span className="text-zinc-600 font-light mx-2">•</span> <span className="section-title-accent whitespace-nowrap">Our Ethos</span>
          </h2>
          <SectionTitleUnderline />
        </div>

        {/* 2-Column Split: The 4 Boxes (Left: Founding Thesis, Right: 3 Tenets) */}
        <div
          ref={contentRef}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch"
        >
          {/* Left Column: The Genesis Manifesto / Founding Thesis */}
          <div
            className={`lg:col-span-5 flex flex-col justify-between p-6 sm:p-7 rounded-2xl bg-[#0c0c11] border border-zinc-800/90 shadow-2xl relative overflow-hidden group scroll-reveal-left ${
              contentInView ? 'is-revealed' : ''
            }`}
          >
            {/* Ambient accent light */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/10 rounded-full blur-[90px] pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[11px] public-label font-bold uppercase tracking-wide text-public-muted">
                  Founding Thesis
                </span>
              </div>

              <h3 className="text-lg sm:text-xl font-bold text-white font-heading mb-3 leading-snug">
                We reject generic collegiate club culture. We build high-conviction strategists.
              </h3>

              <p className="text-xs sm:text-sm text-zinc-300 font-normal leading-relaxed mb-4">
                KCF was engineered at KIIT University to solve a systemic flaw: textbook curricula prepare students for exams, but top-tier boardrooms demand structured problem-solving under ambiguity.
              </p>

              <p className="text-xs text-zinc-400 font-normal leading-relaxed mb-4">
                As an autonomous, student-led strategy collective, our squads run live client advisory engagements, compete in high-stakes national war-rooms, and build institutional frameworks modeled after premier global strategy houses.
              </p>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-zinc-800/80">
                <span className="px-2.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] public-label text-zinc-300">
                  MECE Structuring
                </span>
                <span className="px-2.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] public-label text-zinc-300">
                  Unit Economics
                </span>
                <span className="px-2.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] public-label text-zinc-300">
                  Boardroom Deliverables
                </span>
              </div>
            </div>

            <div className="relative z-10 pt-5 mt-4 border-t border-zinc-800/80 flex items-center justify-end">
              <button
                type="button"
                onClick={onOpenJoin}
                className="inline-flex items-center gap-1.5 text-xs public-label font-bold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
              >
                <span>Join Fellowship</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right Column: 3 Core Tenets Stack */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
            {TENETS.map((tenet, idx) => {
              const isSelected = idx === activeTenet;
              const TenetIcon = tenet.Icon;

              return (
                <button
                  type="button"
                  key={tenet.id}
                  onClick={() => setActiveTenet(idx)}
                  className={`text-left w-full p-4 sm:p-5 rounded-2xl border transition-all duration-300 cursor-pointer relative overflow-hidden flex flex-col justify-between scroll-reveal stagger-${idx + 1} ${
                    contentInView ? 'is-revealed' : ''
                  } ${
                    isSelected
                      ? 'bg-gradient-to-br from-[#140b0e] to-[#0c0c10] border-red-500/50 shadow-xl shadow-red-950/20'
                      : 'bg-[#0a0a0e]/70 border-zinc-800/80 hover:border-zinc-700 hover:bg-[#0c0c11]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                          isSelected
                            ? 'bg-red-600/20 text-red-400 border border-red-500/40 shadow-[0_0_12px_rgba(239,35,60,0.25)]'
                            : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                        }`}
                      >
                        <TenetIcon className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h4 className="text-base sm:text-lg font-bold text-white font-heading">
                          {tenet.title}
                        </h4>
                      </div>
                    </div>
                    <span className="public-label text-[11px] font-bold text-zinc-500 px-2 py-0.5 rounded bg-zinc-900/80 border border-zinc-800">
                      {tenet.id}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-300 leading-relaxed font-normal pl-11">
                    {tenet.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
