import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import CasesPage from './pages/CasesPage.jsx';
import ConnectPage from './pages/ConnectPage.jsx';
import ComingSoonPage from './pages/ComingSoonPage.jsx';
import {useEntries} from './content/ContentProvider.jsx';
import RupeeLoader from './components/RupeeLoader.jsx';
import LogoIntroSequence from './components/LogoIntroSequence.jsx';
import RouteSeo from './components/RouteSeo.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import { MEMBERS_COMING_SOON_META, NOT_FOUND_META } from './config/site.js';


export default function PublicSite() {
  // App sequence state: 'loading_rupee' -> 'logo_fade' -> 'interactive'
  const [appState, setAppState] = useState('loading_rupee');
  const pages=useEntries('page');
  const canView=path=>pages.some(p=>p.path===path&&p.enabled);
  const mainRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const previousPath = useRef(location.pathname);
  const finishRupeeIntro = useCallback(() => setAppState('logo_fade'), []);
  const finishLogoIntro = useCallback(() => setAppState('interactive'), []);
  const activeRoute = location.pathname === MEMBERS_COMING_SOON_META.path
    ? MEMBERS_COMING_SOON_META
    : pages.find(p=>p.path===location.pathname&&p.enabled) ?? NOT_FOUND_META;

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

  const openJoinEventForm = () => {};

  const handleExplorePillars = () => {
    if (location.pathname !== '/') {
      navigate('/#about-section');
    } else {
      const el = document.getElementById('about-section') || document.getElementById('domains-section') || document.getElementById('focus');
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
        onOpenContact={() => navigate('/connect')} 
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
                onOpenContact={() => navigate('/connect')}
              />
            )}
          />
          <Route 
            path="/cases" 
            element={
              canView("/cases") ? <CasesPage onOpenJoin={openJoinEventForm} /> : <NotFoundPage />
            } 
          />
          <Route
            path="/members"
            element={<ComingSoonPage />}
          />
          <Route path="/connect" element={canView("/connect") ? <ConnectPage /> : <NotFoundPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer 
        onOpenJoin={openJoinEventForm} 
        onOpenContact={() => navigate('/connect')} 
      />


    </div>
  );
}
