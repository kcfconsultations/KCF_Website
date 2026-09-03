import React, { useState } from 'react';
import { Sparkles, ArrowRight, Compass } from 'lucide-react';

export default function KineticKcfMarquee() {
  const [speedMultiplier, setSpeedMultiplier] = useState(1);

  return (
    <div 
      onMouseEnter={() => setSpeedMultiplier(2)}
      onMouseLeave={() => setSpeedMultiplier(1)}
      className="relative py-6 bg-[#040407] border-y border-zinc-800/80 overflow-hidden select-none group cursor-crosshair"
    >
      {/* Ambient Red Glows on sides */}
      <div className="absolute left-0 inset-y-0 w-24 bg-gradient-to-r from-[#040407] to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 inset-y-0 w-24 bg-gradient-to-l from-[#040407] to-transparent z-10 pointer-events-none" />

      {/* Infinite scrolling animated marquee */}
      <div className="flex whitespace-nowrap animate-marquee">
        {[1, 2, 3, 4].map((set) => (
          <div key={set} className="flex items-center gap-8 mx-4 text-xs sm:text-sm font-mono tracking-widest uppercase">
            
            <div className="flex items-center gap-2 text-white font-extrabold">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span>KATALYST CONSULTING FORUM</span>
            </div>

            <span className="text-red-500 font-bold">•</span>

            <span className="text-zinc-400 group-hover:text-zinc-200 transition-colors">
              STRUCTURED PROBLEM SOLVING
            </span>

            <span className="text-red-500 font-bold">•</span>

            <span className="text-zinc-400 group-hover:text-zinc-200 transition-colors">
              MECE RIGOR & STRATEGY
            </span>

            <span className="text-red-500 font-bold">•</span>

            <span className="text-white font-bold bg-red-950/60 border border-red-800/50 px-2 py-0.5 rounded">
              KCF 2026
            </span>

            <span className="text-red-500 font-bold">•</span>

            <span className="text-zinc-400 group-hover:text-zinc-200 transition-colors">
              IDEAS INTO ACTION
            </span>

            <span className="text-red-500 font-bold">•</span>
          </div>
        ))}
      </div>
    </div>
  );
}
