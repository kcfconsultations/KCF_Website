import React, { useState, useRef } from 'react';
import { Radio } from 'lucide-react';

export default function RadarVisual() {
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const containerRef = useRef(null);

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    
    // Smooth 3D tilt
    setRotateX(-(y / rect.height) * 18);
    setRotateY((x / rect.width) * 18);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
  };

  return (
    <div className="relative flex items-center justify-center p-4 select-none">
      {/* Background ambient red glow */}
      <div className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-red-600/15 blur-3xl pointer-events-none -z-10 animate-pulse" />
      
      {/* 3D tilt perspective wrapper */}
      <div 
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={handleMouseLeave}
        style={{
          perspective: '1000px',
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          transition: isHovered ? 'transform 0.1s ease-out' : 'transform 0.5s ease-out',
        }}
        className="relative w-[340px] h-[340px] sm:w-[420px] sm:h-[420px] lg:w-[460px] lg:h-[460px] rounded-3xl bg-[#0c0c10]/90 border border-zinc-800/80 shadow-2xl p-6 flex items-center justify-center overflow-hidden group cursor-pointer"
      >
        {/* Subtle grid in container */}
        <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none" />

        {/* Top-left radar status symbol */}
        <div className="absolute top-5 left-5 z-20 flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-zinc-900 border border-zinc-700/80 flex items-center justify-center">
            <Radio className="w-3.5 h-3.5 text-zinc-400 group-hover:text-red-400 transition-colors animate-pulse" />
          </div>
          <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-400 group-hover:text-zinc-300">
            SYSTEM.RADAR // ACTIVE
          </span>
        </div>

        {/* Top-right telemetry info */}
        <div className="absolute top-5 right-5 z-20 hidden sm:flex flex-col items-end">
          <span className="text-[10px] font-mono text-zinc-500">2026 // Q3 INITIATIVE</span>
          <span className="text-[9px] font-mono text-red-500/80">LAT 28.61° N • MBB STRATEGY</span>
        </div>

        {/* Outer Circular Boundary */}
        <div className="relative w-[280px] h-[280px] sm:w-[340px] sm:h-[340px] lg:w-[370px] lg:h-[370px] rounded-full border border-zinc-800 flex items-center justify-center">
          
          {/* Concentric Circle 1 - Outer Thin Red Outline */}
          <div className="absolute inset-0 rounded-full border border-red-500/30 group-hover:border-red-500/50 transition-colors" />

          {/* Concentric Circle 2 - Dashed Rotating Ring */}
          <div className="absolute inset-4 rounded-full border border-dashed border-zinc-700/60 animate-spin-slow" />

          {/* Concentric Circle 3 - Reverse Dashed Ring with Red Accents */}
          <div className="absolute inset-10 rounded-full border border-zinc-800/80 border-t-red-500/60 border-b-red-500/40 animate-spin-reverse-slow" />

          {/* Concentric Circle 4 - Inner Target Ring */}
          <div className="absolute inset-16 rounded-full border border-zinc-800 bg-zinc-950/70 backdrop-blur-sm" />

          {/* Radar Scanning Sweep Beam */}
          <div 
            className="absolute inset-0 rounded-full overflow-hidden pointer-events-none"
            style={{ animation: 'spinSlow 6s linear infinite' }}
          >
            <div className="w-1/2 h-1/2 bg-gradient-to-br from-red-600/35 via-red-600/5 to-transparent origin-bottom-right rounded-tl-full" />
          </div>

          {/* Pulsing Orbit Nodes / Strategic Target Nodes */}
          <div className="absolute top-6 left-16 flex items-center gap-1.5 z-10 animate-pulse">
            <div className="w-2 h-2 rounded-full bg-red-500 ring-4 ring-red-500/20" />
            <span className="text-[9px] font-mono text-zinc-400 bg-black/60 px-1 rounded">DEAL ADVISORY</span>
          </div>

          <div className="absolute bottom-10 right-14 flex items-center gap-1.5 z-10 animate-pulse" style={{ animationDelay: '1s' }}>
            <div className="w-2 h-2 rounded-full bg-red-400 ring-4 ring-red-400/20" />
            <span className="text-[9px] font-mono text-zinc-400 bg-black/60 px-1 rounded">GTM STRATEGY</span>
          </div>

          <div className="absolute top-24 right-6 flex items-center gap-1.5 z-10 animate-pulse" style={{ animationDelay: '1.8s' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-white ring-4 ring-white/20" />
            <span className="text-[9px] font-mono text-zinc-400 bg-black/60 px-1 rounded">IMPACT</span>
          </div>

          {/* Center Logo Showcase */}
          <div className="relative z-20 w-44 h-44 sm:w-56 sm:h-56 rounded-full bg-[#0a0a0d] border border-zinc-700/60 shadow-2xl flex items-center justify-center p-6 group-hover:scale-105 transition-transform duration-500 group-hover:border-red-500/60">
            {/* Ambient inner halo */}
            <div className="absolute inset-2 rounded-full bg-red-600/10 blur-md pointer-events-none" />
            
            {/* The transparent KCF Logo */}
            <img 
              src="/kcf-logo.png" 
              alt="Katalyst Consulting Forum Brand" 
              className="w-full h-full object-contain filter drop-shadow-[0_0_20px_rgba(239,68,68,0.35)] group-hover:drop-shadow-[0_0_30px_rgba(239,68,68,0.65)] transition-all duration-300"
            />
          </div>

          {/* Dynamic Crosshair Lines */}
          <div className="absolute w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-800 to-transparent pointer-events-none" />
          <div className="absolute h-full w-[1px] bg-gradient-to-b from-transparent via-zinc-800 to-transparent pointer-events-none" />

        </div>

        {/* Bottom Badge inside Card */}
        <div className="absolute bottom-4 inset-x-0 flex items-center justify-center z-20">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/90 border border-zinc-800 text-[11px] font-mono text-zinc-300 shadow-md">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            <span>KATALYST STRATEGY ENGINE</span>
          </div>
        </div>

      </div>
    </div>
  );
}
