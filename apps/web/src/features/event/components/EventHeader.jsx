import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import { RECRUITMENT_BRAND } from "../data/recruitment.data.js";

export default function EventHeader({
  onOpenApply,
  headerRef,
  portalActive = false,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      ref={headerRef}
      data-component="event-header"
      data-portal-header={portalActive ? "true" : undefined}
      className={`${
        portalActive ? "fixed inset-x-0 top-0" : "sticky top-0"
      } z-40 border-b border-white/[0.06] bg-[#0D0D0D]/85 backdrop-blur-xl`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Identity — links back to KCF main website */}
        <Link
          to="/"
          data-part="event-brand"
          aria-label="KCF main website"
          className="group flex min-w-0 items-center gap-3 text-left"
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

        {/* Centered Frosted Pill Navigation */}
        <nav
          aria-label="Recruitment sections"
          data-part="event-desktop-nav"
          className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-[#242424]/70 p-1 md:flex"
        >
          {RECRUITMENT_BRAND.navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-1.5 text-sm font-medium text-[#F0EDE5]/80 transition-colors hover:bg-white/[0.06] hover:text-[#F0EDE5]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right Actions: Main Website + Join CTA + Mobile Toggle */}
        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            data-part="header-website-link"
            className="ev-btn-glass hidden items-center gap-1.5 rounded-full px-4 py-2 text-sm sm:inline-flex"
          >
            <span>Main website</span>
            <ArrowUpRight className="h-4 w-4 text-[#777777]" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => onOpenApply()}
            data-part="header-apply-cta"
            className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm"
          >
            <span>Join the crew</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
      <nav
        id="event-mobile-nav"
        aria-label="Mobile recruitment navigation"
        hidden={!mobileOpen}
        className="border-t border-white/[0.06] bg-[#0D0D0D]/95 px-4 py-3 backdrop-blur-xl md:hidden"
      >
        <ul className="space-y-1">
          {RECRUITMENT_BRAND.navLinks.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-[#F0EDE5]/85 transition-colors hover:bg-white/[0.06] hover:text-[#F0EDE5]"
              >
                {item.label}
              </a>
            </li>
          ))}
          <li>
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-[#F0EDE5]/85 transition-colors hover:bg-white/[0.06] hover:text-[#ED2338]"
            >
              <span>Main website</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
