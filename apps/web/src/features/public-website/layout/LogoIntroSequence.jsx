import { useSite } from '../content/ContentProvider.jsx';
import React, { useState, useEffect } from 'react';

export default function LogoIntroSequence({ onComplete }) {
  const site = useSite();
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setIsFading(true);
    }, 400);

    const completeTimer = setTimeout(() => {
      onComplete();
    }, 2400);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div
      data-component="logo-intro"
      aria-hidden="true"
      className={`fixed inset-0 z-50 pointer-events-none flex items-center justify-center transition-all duration-[2000ms] ease-out ${
        isFading ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
      }`}
    >
      {/* Dark background overlay that fades out */}
      <div
        className={`absolute inset-0 bg-[#070709] transition-opacity duration-[2000ms] ease-out ${
          isFading ? 'opacity-0' : 'opacity-95'
        }`}
      />

      {/* Ambient Crimson Halo Glow */}
      <div
        className={`absolute w-[600px] h-[600px] rounded-full bg-red-600/30 blur-[150px] transition-all duration-[2000ms] ease-out ${
          isFading ? 'scale-75 opacity-0' : 'scale-100 opacity-80 animate-pulse'
        }`}
      />

      {/* Center Large KCF Logo Container */}
      <div
        className={`relative z-20 flex flex-col items-center justify-center transition-all duration-[2000ms] ease-out ${
          isFading ? 'scale-90 blur-sm' : 'scale-100 blur-0'
        }`}
      >
        {/* Concentric subtle rings around centered logo */}
        <div className="absolute inset-0 -m-16 rounded-full border border-red-500/30 animate-spin-slow pointer-events-none" />
        <div className="absolute inset-0 -m-28 rounded-full border border-dashed border-red-500/20 animate-spin-reverse-slow pointer-events-none" />

        {/* The KCF Logo */}
        <div className="relative w-64 h-64 sm:w-80 sm:h-80 md:w-96 md:h-96 flex items-center justify-center p-4">
          <img
            src={site.logoUrl}
            alt={site.legalName}
            className="w-full h-full object-contain filter drop-shadow-[0_0_40px_rgba(255,46,46,0.5)]"
          />
        </div>

        {/* Brand Tagline in JetBrains Mono */}
        <div className="mt-4 flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444]" />
          <span className="text-xs sm:text-sm font-mono tracking-[0.3em] text-zinc-300 font-bold uppercase">
            {site.introTagline}
          </span>
          <span className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444]" />
        </div>
      </div>
    </div>
  );
}
