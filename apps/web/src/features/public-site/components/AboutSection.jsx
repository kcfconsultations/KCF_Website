import React from 'react';
import AboutCharterWindow from './AboutCharterWindow.jsx';
import AboutMachineWindow from './AboutMachineWindow.jsx';

export default function AboutSection({ onOpenJoin }) {
  return (
    <section
      id="about-section"
      data-component="about-section"
      aria-labelledby="about-title"
      className="relative bg-[#070709] border-t border-zinc-900/90 overflow-hidden"
    >
      {/* Background Ambience */}
      <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-red-600/5 rounded-full blur-[180px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-amber-600/5 rounded-full blur-[170px] pointer-events-none" />

      {/* Window 1: The Charter & Ethos */}
      <AboutCharterWindow onOpenJoin={onOpenJoin} />

      {/* Window 2: The Syndicate Machine & Track Record */}
      <AboutMachineWindow onOpenJoin={onOpenJoin} />
    </section>
  );
}
