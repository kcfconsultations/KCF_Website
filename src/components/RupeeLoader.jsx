import React, { useState, useEffect } from 'react';

export default function RupeeLoader({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [tickerText, setTickerText] = useState('CALIBRATING VALUATION MODELS...');

  useEffect(() => {
    const tickers = [
      'CALIBRATING VALUATION MODELS...',
      'INDEXING MARKET INTELLIGENCE...',
      'SYNTHESIZING MECE ISSUE TREES...',
      'KATALYST CONSULTING SYSTEM READY'
    ];

    let currentProgress = 0;
    let completeTimer;
    const interval = setInterval(() => {
      currentProgress += 3;
      if (currentProgress > 100) currentProgress = 100;
      setProgress(currentProgress);

      const tickerIndex = Math.min(
        Math.floor((currentProgress / 100) * tickers.length),
        tickers.length - 1
      );
      setTickerText(tickers[tickerIndex]);

      if (currentProgress >= 100) {
        clearInterval(interval);
        completeTimer = setTimeout(() => {
          onComplete();
        }, 300);
      }
    }, 35);

    return () => {
      clearInterval(interval);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div data-component="rupee-loader" role="status" aria-label="Loading KCF" className="fixed inset-0 z-50 bg-[#050508] flex flex-col items-center justify-center select-none overflow-hidden">
      
      {/* Background ambient crimson & gold glow */}
      <div className="absolute w-[450px] h-[450px] rounded-full bg-red-600/15 blur-[120px] pointer-events-none animate-pulse" />
      <div className="absolute w-[300px] h-[300px] rounded-full bg-amber-500/10 blur-[90px] pointer-events-none" />
      <div className="absolute inset-0 bg-grid-pattern opacity-25 pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center max-w-sm px-6 text-center">
        
        {/* Animated Big Rupee (₹) Symbol */}
        <div className="relative w-36 h-36 sm:w-44 sm:h-44 mb-8 flex items-center justify-center">
          
          {/* Outer Pulsing Aura Ring */}
          <div className="absolute inset-0 rounded-full border border-red-500/30 opacity-30" />
          
          {/* Rotating Dashed Orbit */}
          <div className="absolute -inset-3 rounded-full border border-dashed border-red-500/40 animate-spin-slow" />
          
          {/* Inner Glowing Badge Container */}
          <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-2xl bg-[#0d0d14]/90 border border-zinc-700/80 shadow-[0_0_50px_rgba(239,68,68,0.35)] flex items-center justify-center group">
            
            {/* The Big Glowing Rupee Symbol SVG */}
            <svg 
              className="w-16 h-16 sm:w-20 sm:h-20 text-white drop-shadow-[0_0_20px_rgba(239,68,68,0.8)]"
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2.2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              {/* Rupee Symbol Paths with neon stroke */}
              <path d="M6 3h12" className="stroke-red-500 animate-pulse" />
              <path d="M6 8h12" className="stroke-white" />
              <path d="M6 13l8.5 8" className="stroke-red-400" />
              <path d="M6 13h3a4 4 0 0 0 0-8" className="stroke-white" />
            </svg>

            {/* Micro Orbit Particle */}
            <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]" />
          </div>

        </div>

        {/* Brand Overline */}
        <div className="flex items-center gap-2 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-red-400 font-bold">
            KATALYST CONSULTING FORUM
          </span>
        </div>

        {/* Dynamic Telemetry Ticker Text */}
        <div className="h-6 text-xs font-mono text-zinc-400 uppercase tracking-wider mb-6 transition-all duration-200">
          {tickerText}
        </div>

        {/* High-Tech Progress Bar */}
        <div className="w-full max-w-[260px] space-y-2">
          <div role="progressbar" aria-label="Introduction progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-1.5 w-full bg-zinc-900 border border-zinc-800 rounded-full overflow-hidden p-[1px]">
            <div 
              className="h-full bg-gradient-to-r from-red-600 via-red-500 to-amber-400 rounded-full transition-all duration-75 shadow-[0_0_12px_rgba(239,68,68,0.8)]"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
            <span>METRIC // Q3 2026</span>
            <span className="text-red-400 font-bold">{progress}%</span>
          </div>
        </div>

      </div>

    </div>
  );
}
