import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function CallToAction({ onOpenContact }) {
  return (
    <section data-component="contact-call-to-action" aria-labelledby="contact-cta-title" className="relative py-16 sm:py-24 bg-[#070709] border-t border-zinc-800/80 overflow-hidden">
      
      {/* Background subtle radial glow */}
      <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-red-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl bg-[#0b0b0f] border border-zinc-800/90 p-8 sm:p-12 lg:p-16 overflow-hidden">
          
          {/* Subtle grid pattern inside */}
          <div className="absolute inset-0 bg-grid-pattern opacity-20 pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8 lg:gap-12">
            
            {/* Left Content */}
            <div className="max-w-2xl space-y-4">
              
              {/* Red Overline */}
              <div className="text-xs sm:text-sm font-mono font-bold tracking-[0.2em] uppercase text-red-500">
                THE NEXT ROOM IS YOURS.
              </div>

              {/* Headline */}
              <h2 id="contact-cta-title" className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.1]">
                Bring your curiosity. <br className="hidden sm:inline" />
                Leave with momentum.
              </h2>

              <p className="text-sm sm:text-base text-zinc-400 max-w-xl font-normal leading-relaxed pt-1">
                Whether you are an ambitious student aiming to break into top-tier strategy consulting or an organization seeking sharp analytical minds for your next strategic initiative, let’s talk.
              </p>

            </div>

            {/* Right Action Button */}
            <div className="shrink-0 flex items-center">
              <button
                onClick={onOpenContact}
                className="group relative inline-flex items-center gap-3 px-8 py-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-base transition-all duration-200 shadow-xl shadow-red-600/30 hover:shadow-red-600/50 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <span>Start a conversation</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </button>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
