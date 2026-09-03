import React from 'react';
import { Trophy, Award, TrendingUp, Users, Building, ShieldCheck } from 'lucide-react';

const alumniFirms = [
  'McKinsey & Company',
  'Boston Consulting Group',
  'Bain & Company',
  'Kearney',
  'Strategy& (PwC)',
  'Oliver Wyman',
  'Dalberg Advisors',
  'Deloitte Strategy',
  'Google APM / BizOps',
  'Sequoia Capital'
];

export default function ImpactMetrics() {
  return (
    <section className="relative py-16 bg-[#070709] border-t border-zinc-800/80 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Top Ticker: Alumni Placements */}
        <div className="mb-12">
          <div className="text-center text-xs font-mono uppercase tracking-[0.2em] text-zinc-400 mb-6">
            KCF MEMBERS & ALUMNI ADVANCE TO GLOBAL LEADERS
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 max-w-5xl mx-auto">
            {alumniFirms.map((firm, idx) => (
              <div
                key={idx}
                className="px-4 py-2 rounded-xl bg-zinc-900/60 border border-zinc-800 text-xs sm:text-sm font-mono text-zinc-300 hover:border-red-500/40 hover:text-white transition-all"
              >
                {firm}
              </div>
            ))}
          </div>
        </div>

        {/* 4 Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-2xl bg-[#0c0c10] border border-zinc-800 text-center">
            <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white">40+</div>
            <div className="text-xs sm:text-sm font-mono text-red-400 uppercase tracking-wider mt-2">Client Engagements</div>
            <p className="text-xs text-zinc-400 mt-1">High-stakes corporate & social impact projects</p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c0c10] border border-zinc-800 text-center">
            <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white">15+</div>
            <div className="text-xs sm:text-sm font-mono text-red-400 uppercase tracking-wider mt-2">Case Trophies</div>
            <p className="text-xs text-zinc-400 mt-1">Podium finishes at premier national case circuits</p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c0c10] border border-zinc-800 text-center">
            <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white">98%</div>
            <div className="text-xs sm:text-sm font-mono text-red-400 uppercase tracking-wider mt-2">Placement Rate</div>
            <p className="text-xs text-zinc-400 mt-1">Offers in MBB, Tier 1 Strategy, and Tech Product</p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c0c10] border border-zinc-800 text-center">
            <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white">100%</div>
            <div className="text-xs sm:text-sm font-mono text-red-400 uppercase tracking-wider mt-2">Student-Led</div>
            <p className="text-xs text-zinc-400 mt-1">Autonomous peer-to-peer executive culture</p>
          </div>
        </div>

      </div>
    </section>
  );
}
