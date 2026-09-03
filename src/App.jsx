import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import PillarsGrid from './components/PillarsGrid';
import KineticKcfMarquee from './components/KineticKcfMarquee';
import CallToAction from './components/CallToAction';
import Footer from './components/Footer';
import CasesPage from './components/CasesPage';
import MembersPage from './components/MembersPage';
import ContactModal from './components/ContactModal';
import RupeeLoader from './components/RupeeLoader';
import LogoIntroSequence from './components/LogoIntroSequence';

const JOIN_EVENT_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSelR1PLSiRE9iIvh2PcmKy1A5mb_sWOJ0aSbOoi81K3Imi1tQ/viewform';

export default function App() {
  // App sequence state: 'loading_rupee' -> 'logo_fade' -> 'interactive'
  const [appState, setAppState] = useState('loading_rupee');
  const [currentPage, setCurrentPage] = useState('home'); // 'home' | 'cases' | 'members'
  const [isContactOpen, setIsContactOpen] = useState(false);

  const openJoinEventForm = () => {
    window.open(JOIN_EVENT_FORM_URL, '_blank', 'noopener,noreferrer');
  };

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
        onOpenJoin={openJoinEventForm} 
        onOpenContact={() => setIsContactOpen(true)} 
      />

      {/* Multi-Layer Main Views */}
      <main>
        {/* VIEW 1: HOME / OVERVIEW PAGE */}
        {currentPage === 'home' && (
          <div>
            <Hero 
              onOpenJoin={openJoinEventForm} 
              onExplorePillars={handleExplorePillars} 
            />

            {/* Moving Banner 1: Kinetic KCF Strategy Ribbon */}
            <KineticKcfMarquee />

            {/* 4 Pillars Section (01 Learn, 02 Compete, 03 Consult, 04 Innovate) */}
            <PillarsGrid 
              onOpenJoin={openJoinEventForm} 
            />

            {/* Pre-footer Call to Action */}
            <CallToAction 
              onOpenContact={() => setIsContactOpen(true)} 
            />
          </div>
        )}

        {/* VIEW 2: CASES PAGE (Combines Case Studies & Interactive Simulator) */}
        {currentPage === 'cases' && (
          <CasesPage 
            onOpenJoin={openJoinEventForm}
            onOpenContact={() => setIsContactOpen(true)}
          />
        )}

        {/* VIEW 3: MEMBERS PAGE (Leadership, Directory, Alumni Network) */}
        {currentPage === 'members' && (
          <MembersPage 
            onOpenJoin={openJoinEventForm}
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
        onOpenJoin={openJoinEventForm} 
        onOpenContact={() => setIsContactOpen(true)} 
      />

      {/* Interactive Modals */}
      <ContactModal 
        isOpen={isContactOpen} 
        onClose={() => setIsContactOpen(false)} 
      />

    </div>
  );
}
