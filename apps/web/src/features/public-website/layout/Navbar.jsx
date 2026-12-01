import { useSite, useEntries, EventAction, EventLabel, EventSlot } from '../content/ContentProvider.jsx';
import React, { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ArrowRight, ChevronRight, Calendar, Users, Home, Mail, Sparkles } from 'lucide-react';
import { EVENTS_PAGE_META } from '../config/site.js';

export default function Navbar({ onOpenContact }) {
  const site = useSite();
  const pages = useEntries('page');
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const icons = { home: Home, events: Calendar, members: Users, connect: Mail };
  const enabledPages = pages.filter((p) => p.enabled);
  const pagesWithEvents = enabledPages.some((p) => p.path === EVENTS_PAGE_META.path)
    ? enabledPages
    : [
        ...enabledPages.slice(0, Math.min(1, enabledPages.length)),
        { ...EVENTS_PAGE_META, enabled: true },
        ...enabledPages.slice(Math.min(1, enabledPages.length)),
      ];
  const navTabs = pagesWithEvents.map((p) => {
      const pageKey = p.id || p.slug || (p.path ? p.path.replace(/^\//, '') : '');
      const Icon = icons[pageKey] || Home;
      return { ...p, icon: Icon };
    });

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header
      data-component="site-header"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-[#070709]/92 backdrop-blur-xl border-b border-zinc-800/80 py-3 shadow-[0_4px_30px_rgba(0,0,0,0.8)]'
          : 'bg-[#070709]/60 backdrop-blur-md border-b border-white/[0.06] py-3.5'
      }`}
    >
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Left Side: Brand Identity */}
        <Link
          to="/"
          data-part="brand-home"
          aria-label="KCF home"
          onClick={closeMobileMenu}
          className="flex items-center gap-3 cursor-pointer select-none shrink-0 group z-10"
        >
          <span className="relative w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center overflow-hidden group-hover:border-red-500/50 group-hover:shadow-[0_0_15px_rgba(255,46,46,0.3)] transition-all duration-300 shadow-md">
            <img
              src={site.logoUrl}
              alt="KCF Logo"
              className="w-6 h-6 object-contain group-hover:scale-105 transition-transform duration-300"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
            />
          </span>

          <span className="flex flex-col text-left">
            <span className="font-semibold tracking-wider text-base text-white group-hover:text-red-400 transition-colors leading-tight">
              {site.shortName || 'KCF'}
            </span>
            <span className="text-[9px] uppercase tracking-wide text-zinc-400 font-medium whitespace-nowrap public-label">
              Katalyst Consulting Forum
            </span>
          </span>
        </Link>

        {/* Middle: Architectural Horizontal Navigation Links — Always Focused on Center */}
        <nav
          aria-label="Primary"
          data-part="desktop-navigation"
          className="hidden md:flex items-center gap-7 lg:gap-9 px-4 absolute left-1/2 -translate-x-1/2 z-0"
        >
          {navTabs.map((tab) => (
            <NavLink
              key={tab.id}
              to={tab.path}
              end={tab.path === '/'}
              data-page-target={tab.id}
              className={({ isActive }) =>
                `group relative flex items-center gap-2 py-1 text-xs public-label font-semibold uppercase tracking-wide transition-all duration-200 cursor-pointer ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative">
                    {tab.label}
                    {/* Active scarlet underline accent */}
                    <span
                      aria-hidden="true"
                      className={`absolute -bottom-1.5 left-0 right-0 h-[2px] rounded-full transition-all duration-300 ${
                        isActive
                          ? 'bg-red-500 shadow-[0_0_8px_#ff2442] opacity-100 scale-x-100'
                          : 'bg-red-500/0 opacity-0 scale-x-50 group-hover:bg-red-500/40 group-hover:opacity-100 group-hover:scale-x-100'
                      }`}
                    />
                  </span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_#ff2442]"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right Side: Event Action CTA */}
        <div className="hidden md:flex items-center gap-3 shrink-0 ml-auto z-10">
          <EventSlot>
            <div data-event-container="">
              <EventAction
                className="group relative inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-600 text-white font-bold text-xs public-label tracking-wider uppercase transition-all duration-200 shadow-[0_0_20px_rgba(255,46,46,0.3)] hover:shadow-[0_0_28px_rgba(255,46,46,0.55)] hover:scale-[1.02] active:scale-100 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-red-200" />
                <span>{<EventLabel />}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </EventAction>
            </div>
          </EventSlot>
        </div>

        {/* Mobile Hamburger & Action */}
        <div className="flex items-center gap-2 md:hidden ml-auto z-10">
          <EventAction
            className="px-3 py-1.5 text-xs public-label font-bold rounded-full bg-red-600 text-white flex items-center gap-1 shadow-md shadow-red-600/30"
          >
            <span>{<EventLabel />}</span>
            <ArrowRight className="w-3 h-3" />
          </EventAction>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <nav
        id="mobile-navigation"
        aria-label="Mobile"
        hidden={!mobileMenuOpen}
        data-part="mobile-navigation"
        className="md:hidden bg-[#09090d]/98 backdrop-blur-2xl border-b border-zinc-800 px-4 py-6 space-y-3"
      >
        <div className="space-y-1">
          {navTabs.map((tab) => {
            const Icon = tab.icon || Home;
            const tabKey = tab.id || tab.slug || tab.path;
            return (
              <NavLink
                key={tabKey}
                to={tab.path}
                end={tab.path === '/'}
                data-page-target={tab.id}
                onClick={closeMobileMenu}
                className={({ isActive }) =>
                  `w-full flex items-center justify-between py-2.5 px-3 rounded-lg text-sm public-label transition-colors text-left ${
                    isActive ? 'bg-zinc-800/90 text-white font-bold border-l-2 border-red-500' : 'text-zinc-300 hover:bg-zinc-900'
                  }`
                }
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
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenContact();
            }}
            className="w-full py-2.5 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs public-label text-zinc-200 hover:text-white flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-red-500" />
              <span>{site.email}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-zinc-500" />
          </button>

          <EventAction
            onClick={() => {
              setMobileMenuOpen(false);
            }}
            className="w-full py-3 rounded-full bg-red-600 hover:bg-red-500 text-white font-bold text-sm public-label text-center flex items-center justify-center gap-2 shadow-lg shadow-red-600/30"
          >
            <span>{<EventLabel />}</span>
            <ArrowRight className="w-4 h-4" />
          </EventAction>
        </div>
      </nav>
    </header>
  );
}
