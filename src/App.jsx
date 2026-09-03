import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import PillarsGrid from './components/PillarsGrid';
import KineticKcfMarquee from './components/KineticKcfMarquee';
import StockTickerBanner from './components/StockTickerBanner';
import ImpactMetrics from './components/ImpactMetrics';
import CallToAction from './components/CallToAction';
import Footer from './components/Footer';
import CasesPage from './components/CasesPage';
import MembersPage from './components/MembersPage';
import JoinModal from './components/JoinModal';
import ContactModal from './components/ContactModal';
import RupeeLoader from './components/RupeeLoader';
import LogoIntroSequence from './components/LogoIntroSequence';
import { Play } from 'lucide-react';

export default function App() {
  // App sequence state: 'loading_rupee' -> 'logo_fade' -> 'interactive'
  const [appState, setAppState] = useState('loading_rupee');
  const [currentPage, setCurrentPage] = useState('home'); // 'home' | 'cases' | 'members'
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);

  const handleExplorePillars = () => {
    if (currentPage !== 'home') {
      setCurrentPage('home');
      setTimeout(() => {
        const el = document.getElementById('focus');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById('focus');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleReplayIntro = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setAppState('loading_rupee');
  };

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 selection:bg-red-600/30 selection:text-red-200 relative overflow-x-hidden">
      
      {/* 1. Loading Screen with Big Animated Rupee Symbol (₹) */}
      {appState === 'loading_rupee' && (
        <RupeeLoader onComplete={() => setAppState('logo_fade')} />
      )}

      {/* 2. Full-Screen KCF Logo Smooth 2-Second Fade-Out & Disappear */}
      {appState === 'logo_fade' && (
        <LogoIntroSequence onComplete={() => setAppState('interactive')} />
      )}

      {/* Navigation Header with Dynamic Island & Static Left/Right */}
      <Navbar 
        activePage={currentPage}
        onSelectPage={(page) => {
          setCurrentPage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenJoin={() => setIsJoinOpen(true)} 
        onOpenContact={() => setIsContactOpen(true)} 
      />

      {/* Multi-Layer Main Views */}
      <main>
        {/* VIEW 1: HOME / OVERVIEW PAGE */}
        {currentPage === 'home' && (
          <div>
            <Hero 
              onOpenJoin={() => setIsJoinOpen(true)} 
              onExplorePillars={handleExplorePillars} 
            />

            {/* Moving Banner 1: Kinetic KCF Strategy Ribbon */}
            <KineticKcfMarquee />

            {/* 4 Pillars Section (01 Learn, 02 Compete, 03 Consult, 04 Innovate) */}
            <PillarsGrid 
              onOpenJoin={() => setIsJoinOpen(true)} 
            />

            {/* Impact Metrics Summary */}
            <ImpactMetrics />

            {/* Pre-footer Call to Action */}
            <CallToAction 
              onOpenContact={() => setIsContactOpen(true)} 
            />
          </div>
        )}

        {/* VIEW 2: CASES PAGE (Combines Case Studies & Interactive Simulator) */}
        {currentPage === 'cases' && (
          <CasesPage 
            onOpenJoin={() => setIsJoinOpen(true)}
            onOpenContact={() => setIsContactOpen(true)}
          />
        )}

        {/* VIEW 3: MEMBERS PAGE (Leadership, Directory, Alumni Network) */}
        {currentPage === 'members' && (
          <MembersPage 
            onOpenJoin={() => setIsJoinOpen(true)}
            onOpenContact={() => setIsContactOpen(true)}
          />
        )}
      </main>

      {/* Unified Footer */}
      <Footer 
        onSelectPage={(page) => {
          setCurrentPage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenJoin={() => setIsJoinOpen(true)} 
        onOpenContact={() => setIsContactOpen(true)} 
      />

      {/* Replay Intro Animation Floating Trigger */}
      {appState === 'interactive' && (
        <div className="fixed bottom-6 right-6 z-40">
          <button
            onClick={handleReplayIntro}
            title="Replay Rupee Loader & Logo Fade Sequence"
            className="group flex items-center gap-2 px-3.5 py-2 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-400 hover:text-white text-xs font-mono shadow-xl backdrop-blur-md transition-all hover:border-red-500/60 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 text-red-500 group-hover:scale-110 transition-transform" />
            <span className="hidden sm:inline">Replay Intro</span>
          </button>
        </div>
      )}

      {/* Interactive Modals */}
      <JoinModal 
        isOpen={isJoinOpen} 
        onClose={() => setIsJoinOpen(false)} 
      />
      
      <ContactModal 
        isOpen={isContactOpen} 
        onClose={() => setIsContactOpen(false)} 
      />

    </div>
  );
}
