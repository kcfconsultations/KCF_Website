import {useContent,useEntries} from '../../content/ContentProvider.jsx';
import React, { useState } from 'react';
import { ArrowUpRight, BookOpen, Trophy, Briefcase, Lightbulb } from 'lucide-react';
import PillarDetailModal from './PillarDetailModal.jsx';

const icons={BookOpen,Trophy,Briefcase,Lightbulb};

export default function PillarsGrid({ onOpenJoin }) {
  const content=useContent('home');
  const pillarsData=useEntries('pillar').map(p=>({...p,icon:icons[p.icon]}));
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
              <span>{pillarsData.map(p=>p.title.toUpperCase()).join(' • ')}</span>
            </div>
          </div>

          {/* Right Subtitle */}
          <div className="text-sm sm:text-base text-zinc-400 font-normal">
            {content.pillarSubtitle}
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
                    <span>{content.copy.pillarExplore}</span>
                  </span>
                  <span className="text-red-500 font-semibold group-hover:translate-x-1 transition-transform">
                    {content.copy.pillarLearn}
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

