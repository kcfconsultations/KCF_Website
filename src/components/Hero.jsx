import React from 'react';
import { ArrowRight } from 'lucide-react';
import RadarVisual from './RadarVisual';

export default function Hero({ onExplorePillars }) {
  return (
    <section id="about" data-component="home-hero" aria-labelledby="home-title" className="relative min-h-[90vh] pt-32 pb-20 lg:pt-40 lg:pb-32 flex items-center overflow-hidden">
      
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-zinc-800/20 rounded-full blur-[120px] pointer-events-none -z-10" />
      
      {/* Background subtle grid pattern */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Hero Content */}
          <div data-part="content" className="lg:col-span-7 flex flex-col items-start text-left space-y-6 sm:space-y-8">
            
            {/* Red Overline */}
            <div className="inline-flex items-center gap-2">
              <span className="h-[2px] w-6 bg-red-600 inline-block" />
              <span className="text-xs sm:text-sm font-bold uppercase tracking-[0.2em] text-red-500 font-mono">
                Katalyst Consulting Forum, KIIT
              </span>
            </div>

            {/* Display Headline matching mockup */}
            <h1 id="home-title" className="text-4xl sm:text-6xl xl:text-7xl font-extrabold text-white tracking-tight leading-[1.05] sm:leading-[1.04]">
              <span className="block mb-3 text-xl sm:text-2xl xl:text-3xl text-red-500 font-mono font-bold tracking-[0.08em]">
                KCF KIIT
              </span>
              Where sharp <br className="hidden sm:inline" />
              minds move <br className="hidden sm:inline" />
              <span className="text-white">meaningful</span> <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400">
                work forward.
              </span>
            </h1>

            {/* Subtext Paragraph */}
            <p className="text-base sm:text-lg lg:text-xl text-zinc-400 font-normal leading-relaxed max-w-2xl">
              KCF KIIT is the Katalyst Consulting Forum at KIIT. As the university&apos;s official student-led consulting society, we bring analytical clarity, collaborative energy, and a bias toward action to the questions that matter.
            </p>

            {/* CTA Buttons & Badges */}
            <div data-part="actions" className="flex flex-wrap items-center gap-4 sm:gap-6 pt-2">
              
              {/* Primary Red Button: Meet KCF -> */}
              <button
                onClick={onExplorePillars}
                className="group inline-flex items-center gap-3 px-7 py-3.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-base transition-all duration-200 shadow-xl shadow-red-600/30 hover:shadow-red-600/50 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <span>Meet KCF</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </button>

              {/* Status / Tag Pill */}
              <div className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-zinc-900/80 border border-zinc-800 text-xs sm:text-sm font-mono tracking-wide text-zinc-300 backdrop-blur-sm">
                <span className="text-red-500 font-bold">2026</span>
                <span className="text-zinc-600">•</span>
                <span>STUDENT-LED</span>
                <span className="text-zinc-600">•</span>
                <span>IMPACT-DRIVEN</span>
              </div>

            </div>

          </div>

          {/* Right Column: Interactive Radar Logo Visual */}
          <div data-part="strategy-visual" className="lg:col-span-5 flex justify-center lg:justify-end">
            <RadarVisual />
          </div>

        </div>
      </div>
    </section>
  );
}
