import React from 'react';
import '../styles/public-typography.css';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import RouteSeo from './RouteSeo.jsx';
import RupeeLoader from './RupeeLoader.jsx';
import LogoIntroSequence from './LogoIntroSequence.jsx';

/**
 * PublicShell
 * Top-level application shell for the public website.
 * Encapsulates the skip link, route SEO, intro sequence loaders,
 * primary navbar, accessible main landmark, and footer.
 * Parallels AdminShell.jsx in the admin workspace.
 */
export default function PublicShell({ siteState, children }) {
  const {
    appState,
    finishRupeeIntro,
    finishLogoIntro,
    activeRoute,
    mainRef,
    openJoinEventForm,
    openContact,
  } = siteState;

  return (
    <div
      data-component="app-shell"
      className="public-site min-h-screen bg-[#070709] text-zinc-100 selection:bg-red-600/30 selection:text-red-200 relative overflow-x-hidden"
    >
      <RouteSeo />
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* 1. Loading Screen with Big Animated Rupee Symbol (₹) */}
      {appState === 'loading_rupee' && (
        <RupeeLoader onComplete={finishRupeeIntro} />
      )}

      {/* 2. Full-Screen KCF Logo Smooth 2-Second Fade-Out & Disappear */}
      {appState === 'logo_fade' && (
        <LogoIntroSequence onComplete={finishLogoIntro} />
      )}

      {/* Navigation Header */}
      <Navbar
        onOpenJoin={openJoinEventForm}
        onOpenContact={openContact}
      />

      {/* Primary Accessible Main Landmark */}
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        aria-label={activeRoute.mainLabel}
      >
        {children}
      </main>

      {/* Site Footer */}
      <Footer
        onOpenJoin={openJoinEventForm}
        onOpenContact={openContact}
      />
    </div>
  );
}
