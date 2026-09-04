import React, { useState } from 'react';
import { ArrowUpRight, BookOpen, Trophy, Briefcase, Lightbulb } from 'lucide-react';
import PillarDetailModal from './PillarDetailModal';

const pillarsData = [
  {
    id: '01',
    title: 'Learn',
    desc: 'Practice structured thinking, business fundamentals, and the craft of clear recommendations.',
    longDescription: 'Our foundational bootcamp equips members with management consulting rigor. Master MECE structuring, hypothesis-driven problem solving, financial valuation, and executive storytelling through intense weekly casework.',
    icon: BookOpen,
    tag: 'FOUNDATIONAL RIGOR',
    highlights: [
      'MECE & Issue Tree Structuring',
      'Market Sizing & Profitability Analysis',
      '3-Statement Financial Modeling',
      'Executive Slide Architecture & Pyramid Principle'
    ],
    timeline: '6-Week Core Bootcamp'
  },
  {
    id: '02',
    title: 'Compete',
    desc: 'Test your team against live cases, ambitious peers, and high-stakes constraints.',
    longDescription: 'KCF squads battle in premier national and international business case competitions. From 24-hour sprint challenges to multi-stage strategy tournaments, we train under live pressure with dedicated alumni mentors.',
    icon: Trophy,
    tag: 'CHAMPIONSHIP SQUADS',
    highlights: [
      'National Case Competition War-Rooms',
      'Live 24-Hour Hackathon Sprints',
      'Alumni MBB Judge Panels',
      'Podium Track Record & Cash Prize Grants'
    ],
    timeline: 'Year-Round Competitive Circuits'
  },
  {
    id: '03',
    title: 'Consult',
    desc: 'Turn analysis into action through thoughtful work for partners and real communities.',
    longDescription: 'We deliver high-impact advisory for high-growth tech startups, social enterprises, and institutional clients. Teams conduct primary market research, optimize operations, and formulate executable go-to-market strategies.',
    icon: Briefcase,
    tag: 'LIVE CLIENT ENGAGEMENT',
    highlights: [
      'Direct Stakeholder & Founder Interviews',
      'Go-To-Market (GTM) Expansion Playbooks',
      'Operational Efficiency & Pricing Strategy',
      'End-of-Term Executive Board Presentations'
    ],
    timeline: '8-10 Week Client Engagements'
  },
  {
    id: '04',
    title: 'Innovate',
    desc: 'Explore original ideas, new perspectives, and more useful ways forward.',
    longDescription: 'Beyond traditional frameworks, KCF fosters experimental thinking. We publish industry whitepapers, research AI-driven decision systems, and incubate internal student-led business ventures from zero to one.',
    icon: Lightbulb,
    tag: 'THOUGHT LEADERSHIP',
    highlights: [
      'KCF Quarterly Strategy Whitepapers',
      'AI & Data-Driven Strategy Tooling',
      'Venture Ideation & Incubator Sprints',
      'Executive Fireside Chats & Thought Series'
    ],
    timeline: 'Continuous Lab Cycles'
  }
];

export default function PillarsGrid({ onOpenJoin }) {
  const [selectedPillar, setSelectedPillar] = useState(null);
  const [mousePos, setMousePos] = useState({});

  const handleMouseMove = (e, index) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos(prev => ({
      ...prev,
      [index]: {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      }
    }));
  };

  return (
    <section id="focus" data-component="pillars-grid" aria-labelledby="pillars-title" className="relative py-20 lg:py-28 bg-[#070709] border-t border-zinc-900 overflow-hidden">
      <h2 id="pillars-title" className="sr-only">The four KCF pillars</h2>
      
      {/* Background ambient lighting */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-red-600/5 rounded-full blur-[160px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 lg:mb-16 border-b border-zinc-800/80 pb-6">
          
          {/* Left Red Overline */}
          <div className="space-y-1">
            <div className="text-xs sm:text-sm font-mono font-bold tracking-[0.18em] uppercase text-red-500 flex items-center gap-2">
              <span>LEARN</span>
              <span className="text-zinc-600">•</span>
              <span>COMPETE</span>
              <span className="text-zinc-600">•</span>
              <span>CONSULT</span>
              <span className="text-zinc-600">•</span>
              <span>INNOVATE</span>
            </div>
          </div>

          {/* Right Subtitle */}
          <div className="text-sm sm:text-base text-zinc-400 font-normal">
            Four ways we build sharper thinkers and stronger teams.
          </div>

        </div>

        {/* 2x2 Bento Cards Grid */}
        <div data-part="cards" className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {pillarsData.map((pillar, index) => {
            const currentMouse = mousePos[index] || { x: 0, y: 0 };

            return (
              <article
                key={pillar.id}
                data-component="pillar-card"
                data-pillar={pillar.title.toLowerCase()}
                aria-labelledby={`pillar-${pillar.id}-title`}
                onMouseMove={(e) => handleMouseMove(e, index)}
                className="group relative rounded-2xl bg-[#0c0c10] border border-zinc-800/90 p-8 sm:p-10 transition-all duration-300 hover:border-red-500/50 hover:shadow-2xl hover:shadow-red-950/30 cursor-pointer overflow-hidden flex flex-col justify-between min-h-[260px] sm:min-h-[290px]"
              >
                {/* Mouse Spotlight Follower */}
                <div
                  className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{
                    background: `radial-gradient(400px circle at ${currentMouse.x}px ${currentMouse.y}px, rgba(239, 68, 68, 0.12), transparent 70%)`
                  }}
                />

                {/* Top Card Header: Red Number & Arrow */}
                <div>
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                      <span className="text-sm sm:text-base font-mono font-bold text-red-500 tracking-wider">
                        {pillar.id}
                      </span>
                      <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-500 bg-zinc-900/90 px-2 py-0.5 rounded border border-zinc-800/80">
                        {pillar.tag}
                      </span>
                    </div>

                    <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 group-hover:text-white group-hover:border-red-500/60 group-hover:bg-red-600/20 transition-all duration-300">
                      <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                  </div>

                  {/* Title */}
                  <h3 id={`pillar-${pillar.id}-title`} className="text-2xl sm:text-3xl font-extrabold text-white mb-3 group-hover:text-red-400 transition-colors">
                    {pillar.title}
                  </h3>

                  {/* Description */}
                  <p id={`pillar-${pillar.id}-description`} className="text-sm sm:text-base text-zinc-400 font-normal leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>

                {/* Bottom Card Interactive Indicator */}
                <div className="pt-6 mt-4 border-t border-zinc-800/60 flex items-center justify-between text-xs font-mono text-zinc-400 group-hover:text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500/60 group-hover:bg-red-500" />
                    <span>Explore curriculum & cases</span>
                  </span>
                  <span className="text-red-500 font-semibold group-hover:translate-x-1 transition-transform">
                    Learn more &rarr;
                  </span>
                </div>

                <button
                  type="button"
                  data-part="open-details"
                  className="absolute inset-0 z-10 rounded-2xl cursor-pointer focus-visible:outline-offset-[-4px]"
                  aria-labelledby={`pillar-${pillar.id}-title`}
                  aria-describedby={`pillar-${pillar.id}-description`}
                  aria-haspopup="dialog"
                  onClick={() => setSelectedPillar(pillar)}
                />
              </article>
            );
          })}
        </div>

      </div>

      {/* Pillar Deep Dive Modal */}
      <PillarDetailModal 
        pillar={selectedPillar} 
        onClose={() => setSelectedPillar(null)} 
        onApply={onOpenJoin}
      />

    </section>
  );
}
