import React, { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ArrowRight, ChevronRight, Briefcase, Users, Home, Mail, Sparkles } from 'lucide-react';
import { ROUTES } from '../config/site.js';

export default function Navbar({ onOpenJoin, onOpenContact }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navTabs = [
    { ...ROUTES.home, icon: Home },
    { ...ROUTES.cases, icon: Briefcase },
    { ...ROUTES.members, icon: Users },
  ];

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header data-component="site-header" className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      isScrolled ? 'bg-[#070709]/85 backdrop-blur-xl border-b border-zinc-800/80 py-3 shadow-2xl' : 'bg-transparent py-4'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        
        {/* Left Side (Static Brand): KCF Logo, KCF, and Katalyst Consulting Forum */}
        <Link
          to="/"
          data-part="brand-home"
          aria-label="KCF home"
          onClick={closeMobileMenu}
          className="flex items-center gap-3 cursor-pointer select-none shrink-0 group"
        >
          <span className="relative w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center overflow-hidden group-hover:border-red-500/50 transition-all duration-300 shadow-md">
            <img 
              src="/kcf-logo.png" 
              alt="KCF Logo" 
              className="w-7 h-7 object-contain group-hover:scale-105 transition-transform duration-300"
            />
            <span aria-hidden="true" className="absolute inset-0 bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          </span>

          <span className="flex flex-col text-left">
            <span className="font-extrabold tracking-wider text-lg text-white group-hover:text-red-400 transition-colors leading-tight">
              KCF
            </span>
            <span className="text-[9px] uppercase tracking-wider text-zinc-400 font-medium whitespace-nowrap font-mono">
              KATALYST CONSULTING FORUM
            </span>
          </span>
        </Link>

        {/* Middle Part: Dynamic Island Theme (iPhone Style Floating Pill) */}
        <nav aria-label="Primary" data-part="desktop-navigation" className="hidden md:flex items-center justify-center flex-1 mx-4 lg:mx-8">
          <div 
            className="group/island relative flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/95 border border-zinc-800/90 shadow-2xl shadow-black/90 backdrop-blur-2xl transition-all duration-300 hover:border-zinc-700 hover:shadow-red-950/20"
          >
            {/* Ambient Island Inner Glow */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-red-600/5 via-transparent to-red-600/5 pointer-events-none" />

            {/* Navigation Tabs */}
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.id}
                  to={tab.path}
                  end={tab.path === '/'}
                  data-page-target={tab.id}
                  className={({ isActive }) => `relative flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-mono font-medium transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-zinc-800/90 text-white font-bold shadow-inner border border-zinc-700/80'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
                  }`}
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-red-500' : 'text-zinc-400'}`} />
                      <span>{tab.label}</span>
                      {isActive && <span aria-hidden="true" className="w-1 h-1 rounded-full bg-red-500" />}
                    </>
                  )}
                </NavLink>
              );
            })}

            {/* Connect / Contact Trigger inside Dynamic Island */}
            <button
              onClick={onOpenContact}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-mono text-zinc-400 hover:text-white hover:bg-zinc-900/60 transition-all cursor-pointer border-l border-zinc-800/80 ml-1"
            >
              <Mail className="w-3.5 h-3.5 text-zinc-400" />
              <span>Connect</span>
            </button>
          </div>
        </nav>

        {/* Right Side: Static "Join The Event" Action Button */}
        <div className="hidden md:flex invisible items-center gap-3 shrink-0" aria-hidden="true">
          <button
            onClick={onOpenJoin}
            className="group relative inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs sm:text-sm font-mono tracking-wide transition-all duration-200 shadow-lg shadow-red-600/30 hover:shadow-red-600/50 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Join The Event</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Mobile Menu & Dynamic Island Mini Pill */}
        <div className="flex md:hidden items-center gap-2">
          <button
            onClick={onOpenJoin}
            className="hidden px-3 py-1.5 text-xs font-mono font-bold rounded-lg bg-red-600 text-white items-center gap-1 shadow-md shadow-red-600/30"
          >
            <span>Join Event</span>
            <ArrowRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

      </div>

      {/* Mobile Drawer Menu */}
        <nav id="mobile-navigation" aria-label="Mobile" hidden={!mobileMenuOpen} data-part="mobile-navigation" className="md:hidden bg-[#09090d]/95 backdrop-blur-2xl border-b border-zinc-800 px-4 py-6 space-y-3">
          <div className="space-y-1">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.id}
                  to={tab.path}
                  end={tab.path === '/'}
                  data-page-target={tab.id}
                  onClick={closeMobileMenu}
                  className={({ isActive }) => `w-full flex items-center justify-between py-2.5 px-3 rounded-lg text-sm font-mono transition-colors text-left ${
                    isActive ? 'bg-zinc-800 text-white font-bold' : 'text-zinc-300 hover:bg-zinc-900'
                  }`}
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-red-500' : 'text-zinc-400'}`} />
                        <span>{tab.label}</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-zinc-500" />
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>

          <div className="pt-2 border-t border-zinc-800/60 space-y-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenContact();
              }}
              className="w-full py-2.5 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-200 hover:text-white flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-red-500" />
                <span>kcf.consultations@gmail.com</span>
              </span>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenJoin();
              }}
              className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm font-mono text-center flex items-center justify-center gap-2 shadow-lg shadow-red-600/30"
              style={{ display: "none" }}
            >
              <span>Join The Event</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </nav>
    </header>
  );
}
