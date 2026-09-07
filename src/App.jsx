import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CasesPage from './components/CasesPage';
import MembersPage from './components/MembersPage';
import ContactModal from './components/ContactModal';
import RupeeLoader from './components/RupeeLoader';
import LogoIntroSequence from './components/LogoIntroSequence';
import RouteSeo from './components/RouteSeo';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import { NOT_FOUND_META, ROUTES_BY_PATH } from './config/site.js';

const JOIN_EVENT_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSelR1PLSiRE9iIvh2PcmKy1A5mb_sWOJ0aSbOoi81K3Imi1tQ/viewform';

export default function App() {
  // App sequence state: 'loading_rupee' -> 'logo_fade' -> 'interactive'
  const [appState, setAppState] = useState('loading_rupee');
  const [isContactOpen, setIsContactOpen] = useState(false);
  const mainRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const previousPath = useRef(location.pathname);
  const finishRupeeIntro = useCallback(() => setAppState('logo_fade'), []);
  const finishLogoIntro = useCallback(() => setAppState('interactive'), []);
  const activeRoute = ROUTES_BY_PATH[location.pathname] ?? NOT_FOUND_META;

  useEffect(() => {
    if (previousPath.current !== location.pathname) {
      mainRef.current?.focus({ preventScroll: true });
      previousPath.current = location.pathname;
    }

    if (location.hash) {
      const anchor = document.getElementById(location.hash.slice(1));
      anchor?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location.pathname, location.hash]);

  const openJoinEventForm = () => {
    window.open(JOIN_EVENT_FORM_URL, '_blank', 'noopener,noreferrer');
  };

  const handleExplorePillars = () => {
    if (location.pathname !== '/') {
      navigate('/#focus');
    } else {
      const el = document.getElementById('focus');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div data-component="app-shell" className="min-h-screen bg-[#070709] text-zinc-100 selection:bg-red-600/30 selection:text-red-200 relative overflow-x-hidden">
      <RouteSeo />
      <a href="#main-content" className="skip-link">Skip to main content</a>
      
      {/* 1. Loading Screen with Big Animated Rupee Symbol (₹) */}
      {appState === 'loading_rupee' && (
        <RupeeLoader onComplete={finishRupeeIntro} />
      )}

      {/* 2. Full-Screen KCF Logo Smooth 2-Second Fade-Out & Disappear */}
      {appState === 'logo_fade' && (
        <LogoIntroSequence onComplete={finishLogoIntro} />
      )}

      {/* Navigation Header with Dynamic Island & Static Left/Right */}
      <Navbar 
        onOpenJoin={openJoinEventForm} 
        onOpenContact={() => setIsContactOpen(true)} 
      />

      {/* Routes only select frontend views; deployment remains static. */}
      <main id="main-content" ref={mainRef} tabIndex={-1} aria-label={activeRoute.mainLabel}>
        <Routes>
          <Route
            path="/"
            element={(
              <HomePage
                onExplorePillars={handleExplorePillars}
                onOpenJoin={openJoinEventForm}
                onOpenContact={() => setIsContactOpen(true)}
              />
            )}
          />
          <Route 
            path="/cases" 
            element={
              <CasesPage onOpenJoin={openJoinEventForm} />
            } 
          />
          <Route
            path="/members"
            element={(
              <MembersPage
                onOpenJoin={openJoinEventForm}
                onOpenContact={() => setIsContactOpen(true)}
              />
            )}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer 
        onOpenJoin={openJoinEventForm} 
        onOpenContact={() => setIsContactOpen(true)} 
      />

      <ContactModal 
        isOpen={isContactOpen} 
        onClose={() => setIsContactOpen(false)} 
      />
    </div>
  );
}
