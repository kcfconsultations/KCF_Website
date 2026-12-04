import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Menu, QrCode } from "lucide-react";
import { RECRUITMENT_BRAND } from "../data/recruitment.data.js";
import { isEventHost, MAIN_SITE_ORIGIN } from "../event.manifest.js";

const MENU_ID = "event-nav-menu";
const WIDE_QUERY = "(min-width: 48rem)";

function subscribeWide(onChange) {
  const mql = window.matchMedia(WIDE_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

// Server/no-script snapshot is the collapsed layout (popover menu).
function useIsWide() {
  return useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => false,
  );
}

const supportsNativeScrollspy = () =>
  typeof CSS !== "undefined" &&
  Boolean(CSS.supports?.("scroll-target-group: auto"));

/**
 * Scrollspy. Native path: `scroll-target-group` + `:target-current` drive the
 * visual state in CSS, and aria-current is mirrored on `scrollend`.
 * Fallback path: a rAF-throttled scroll listener sets both the `is-current`
 * class and aria-current.
 */
function useActiveSection(menuRef) {
  const [activeHref, setActiveHref] = useState("");
  // Safe to read at render: it only affects a class that is absent until a
  // section becomes active, so server and client markup still match.
  const usesNative = supportsNativeScrollspy();

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    if (usesNative) {
      const syncFromCss = () => {
        const current = menuRef.current?.querySelector("a:target-current");
        const next = current?.getAttribute("href") || "";
        setActiveHref((prev) => (prev === next ? prev : next));
      };
      syncFromCss();
      document.addEventListener("scrollend", syncFromCss);
      return () => document.removeEventListener("scrollend", syncFromCss);
    }

    const sectionIds = RECRUITMENT_BRAND.navLinks
      .map((item) => item.href.replace(/^#/, ""))
      .filter(Boolean);

    let rafId = 0;
    const syncFromScroll = () => {
      rafId = 0;
      const activationLine = Math.min(220, window.innerHeight * 0.32);
      let next = "";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= activationLine) {
          next = `#${id}`;
        }
      }
      setActiveHref((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncFromScroll);
    };

    syncFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [menuRef, usesNative]);

  return { activeHref, usesNative };
}

export default function EventHeader({
  onOpenApply,
  headerRef,
  portalActive = false,
  hasRegistered = false,
}) {
  const menuRef = useRef(null);
  const isWide = useIsWide();
  const { activeHref, usesNative } = useActiveSection(menuRef);

  // Close the narrow popover menu after following an in-page link.
  const closeMenu = () => {
    const menu = menuRef.current;
    if (menu?.matches?.(":popover-open")) menu.hidePopover();
  };

  return (
    <header
      ref={headerRef}
      data-component="event-header"
      data-portal-header={portalActive ? "true" : undefined}
      className={`${
        portalActive ? "fixed inset-x-0 top-0" : "sticky top-0"
      } z-40 border-b border-white/[0.08] bg-[#0D0D0D]/90 backdrop-blur-md`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-8">
        {/* Brand — links back to the main KCF website */}
        {isEventHost() ? (
          <a
            href={MAIN_SITE_ORIGIN}
            data-part="event-brand"
            aria-label="KCF main website"
            className="group flex min-w-0 items-center gap-3 justify-self-start"
          >
            <img
              src="/kcf-logo.png"
              alt=""
              width="28"
              height="28"
              className="h-7 w-7 shrink-0 object-contain"
            />
            <span className="ev-heading-font text-lg leading-none tracking-tight text-[#F0EDE5]">
              {RECRUITMENT_BRAND.title}
            </span>
            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-white/15 lg:block"
            />
            <span className="hidden truncate text-[13px] text-[#777777] transition-colors group-hover:text-[#F0EDE5]/80 lg:block">
              {RECRUITMENT_BRAND.subtitle}
            </span>
          </a>
        ) : (
          <Link
            to="/"
            data-part="event-brand"
            aria-label="KCF main website"
            className="group flex min-w-0 items-center gap-3 justify-self-start"
          >
            <img
              src="/kcf-logo.png"
              alt=""
              width="28"
              height="28"
              className="h-7 w-7 shrink-0 object-contain"
            />
            <span className="ev-heading-font text-lg leading-none tracking-tight text-[#F0EDE5]">
              {RECRUITMENT_BRAND.title}
            </span>
            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-white/15 lg:block"
            />
            <span className="hidden truncate text-[13px] text-[#777777] transition-colors group-hover:text-[#F0EDE5]/80 lg:block">
              {RECRUITMENT_BRAND.subtitle}
            </span>
          </Link>
        )}

        {/* One navigation tree: inline when wide, native popover when narrow */}
        <nav
          aria-label="Recruitment sections"
          data-part="event-nav"
          className="order-last h-full md:order-none md:justify-self-center"
        >
          <button
            type="button"
            popoverTarget={MENU_ID}
            aria-controls={MENU_ID}
            className="ev-nav-toggle inline-flex h-full cursor-pointer items-center gap-2 text-sm font-medium text-[#F0EDE5]/80 hover:text-[#F0EDE5] md:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>Menu</span>
          </button>

          <ul
            id={MENU_ID}
            ref={menuRef}
            popover={isWide ? undefined : "auto"}
            className="ev-nav-menu"
          >
            {RECRUITMENT_BRAND.navLinks.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={closeMenu}
                    aria-current={isActive ? "true" : undefined}
                    className={`ev-nav-link${
                      !usesNative && isActive ? " is-current" : ""
                    }`}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Primary action */}
        <div className="ml-auto flex items-center justify-self-end md:ml-0">
          <button
            type="button"
            onClick={() => onOpenApply()}
            data-part="header-apply-cta"
            className="ev-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-md px-3.5 py-2 text-sm"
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
        </div>
      </div>
    </header>
  );
}
