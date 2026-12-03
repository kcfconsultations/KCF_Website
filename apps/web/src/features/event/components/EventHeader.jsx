import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Menu, QrCode, X } from "lucide-react";
import { RECRUITMENT_BRAND } from "../data/recruitment.data.js";

export default function EventHeader({
  onOpenApply,
  headerRef,
  portalActive = false,
  hasRegistered = false,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState("");

  // Scroll spy: only activate once a section crosses into view below the hero
  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const sectionIds = RECRUITMENT_BRAND.navLinks
      .map((item) => item.href.replace(/^#/, ""))
      .filter(Boolean);

    let rafId = 0;
    const syncActiveSection = () => {
      rafId = 0;
      const activationLine = Math.min(220, window.innerHeight * 0.32);
      let nextHref = "";

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= activationLine) {
          nextHref = `#${id}`;
        }
      }

      setActiveHref((prev) => (prev === nextHref ? prev : nextHref));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncActiveSection);
    };

    syncActiveSection();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Close mobile menu on Escape or outside click
  useEffect(() => {
    if (!mobileOpen || typeof document === "undefined") return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    const handlePointerDown = (event) => {
      if (!event.target?.closest?.('[data-component="event-header"]')) {
        setMobileOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [mobileOpen]);

  return (
    <header
      ref={headerRef}
      data-component="event-header"
      data-portal-header={portalActive ? "true" : undefined}
      className={`${
        portalActive ? "fixed inset-x-0 top-0" : "sticky top-0"
      } z-40 border-b border-white/[0.06] bg-[#0D0D0D]/85 backdrop-blur-xl`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-8">
        {/* Brand Identity — links back to KCF main website */}
        <Link
          to="/"
          data-part="event-brand"
          aria-label="KCF main website"
          className="group flex min-w-0 items-center gap-3 justify-self-start text-left"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#242424] shadow-md transition-all duration-200 group-hover:border-[#ED2338]/50 group-hover:shadow-[0_0_18px_rgba(237,35,56,0.35)]">
            <img
              src="/kcf-logo.png"
              alt="KCF Logo"
              className="h-6 w-6 object-contain transition-transform duration-200 group-hover:scale-105"
            />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="ev-heading-font text-lg font-semibold tracking-tight text-[#F0EDE5] transition-colors group-hover:text-[#ED2338]">
              {RECRUITMENT_BRAND.title}
            </span>
            <span className="hidden text-xs text-[#777777] sm:block">
              {RECRUITMENT_BRAND.subtitle}
            </span>
          </span>
        </Link>

        {/* True-Centered Frosted Pill Navigation with Scroll Spy */}
        <nav
          aria-label="Recruitment sections"
          data-part="event-desktop-nav"
          className="hidden items-center gap-1 justify-self-center rounded-full border border-white/[0.08] bg-[#242424]/70 p-1 md:flex"
        >
          {RECRUITMENT_BRAND.navLinks.map((item) => {
            const isActive = activeHref === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={isActive ? "location" : undefined}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-white/[0.1] text-[#F0EDE5]"
                    : "text-[#F0EDE5]/75 hover:bg-white/[0.06] hover:text-[#F0EDE5]"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right Actions: Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-2.5 justify-self-end">
          <button
            type="button"
            onClick={() => onOpenApply()}
            data-part="header-apply-cta"
            className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm"
          >
            {hasRegistered ? (
              <>
                <QrCode className="h-4 w-4" aria-hidden="true" />
                <span>Your QR</span>
              </>
            ) : (
              <>
                <span>Join the crew</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/[0.08] bg-[#242424] text-[#F0EDE5]/85 transition-colors hover:border-[#ED2338]/40 hover:text-[#F0EDE5] md:hidden"
            aria-label={mobileOpen ? "Close section menu" : "Open section menu"}
            aria-expanded={mobileOpen}
            aria-controls="event-mobile-nav"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      <div
        id="event-mobile-nav"
        aria-hidden={!mobileOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out md:hidden ${
          mobileOpen
            ? "grid-rows-[1fr] opacity-100"
            : "pointer-events-none grid-rows-[0fr] opacity-0"
        }`}
      >
        <nav
          aria-label="Mobile recruitment navigation"
          className="overflow-hidden border-t border-white/[0.06] bg-[#0D0D0D]/95 backdrop-blur-xl"
        >
          <ul className="space-y-1 px-4 py-3">
            {RECRUITMENT_BRAND.navLinks.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    tabIndex={mobileOpen ? 0 : -1}
                    aria-current={isActive ? "location" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`block rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition-colors ${
                      isActive
                        ? "bg-white/[0.08] text-[#F0EDE5]"
                        : "text-[#F0EDE5]/85 hover:bg-white/[0.06] hover:text-[#F0EDE5]"
                    }`}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
            <li>
              <Link
                to="/"
                tabIndex={mobileOpen ? 0 : -1}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-[#F0EDE5]/75 transition-colors hover:bg-white/[0.06] hover:text-[#ED2338]"
              >
                <span>Main website</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
