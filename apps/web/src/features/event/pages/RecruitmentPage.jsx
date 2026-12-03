import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, Play, QrCode } from "lucide-react";
import {
  CREW_ROLES,
  RECRUITMENT_HERO,
} from "../data/recruitment.data.js";
import { fetchApplicantEventState } from "../services/recruitment-client.js";
import EventHeader from "../components/EventHeader.jsx";
import InfiltrationPortal from "../components/InfiltrationPortal.jsx";
import HeistMaskDossier from "../components/HeistMaskDossier.jsx";
import EventMarquee from "../components/EventMarquee.jsx";
import CrewRolesSection from "../components/CrewRolesSection.jsx";
import MasterplanSection from "../components/MasterplanSection.jsx";
import JoinKcfSection from "../components/JoinKcfSection.jsx";
import RecruitmentFaqSection from "../components/RecruitmentFaqSection.jsx";
import ApplicationDialog from "../components/ApplicationDialog.jsx";
import Footer from "../../public-website/layout/Footer.jsx";

function readInitialOAuthParams() {
  if (typeof window === "undefined") {
    return { shouldOpen: false, roleId: "", authError: "" };
  }
  const params = new URLSearchParams(window.location.search);
  const shouldOpen = params.get("apply") === "1" || Boolean(params.get("authError"));
  const roleParam = params.get("role");
  const roleId =
    roleParam && CREW_ROLES.some((r) => r.id === roleParam)
      ? roleParam
      : "";
  return {
    shouldOpen,
    roleId,
    authError: params.get("authError") || "",
  };
}

export default function RecruitmentPage() {
  const { hash, key: locationKey } = useLocation();
  const [initialOAuth] = useState(readInitialOAuthParams);
  const [selectedRoleId, setSelectedRoleId] = useState(
    initialOAuth.roleId || CREW_ROLES[0].id,
  );
  const [dialogRoleId, setDialogRoleId] = useState(initialOAuth.roleId);
  const [dialogOpen, setDialogOpen] = useState(initialOAuth.shouldOpen);
  const [authErrorCode, setAuthErrorCode] = useState(initialOAuth.authError);
  const [hasRegistered, setHasRegistered] = useState(false);
  const [portalDismissed, setPortalDismissed] = useState(initialOAuth.shouldOpen);
  const headerRef = useRef(null);
  const resetScrollOnMount = locationKey !== "default" && !hash;
  const [portalActive, setPortalActive] = useState(() => {
    if (typeof window === "undefined") return false;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const effectivePortalActive = portalActive && !portalDismissed;

  // Silently check if the visitor already has an active KIIT registration
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    let active = true;
    fetchApplicantEventState()
      .then((state) => {
        if (active) setHasRegistered(Boolean(state?.registration));
      })
      .catch(() => {
        // Ignore unauthenticated / offline checks on initial page load
      });
    return () => {
      active = false;
    };
  }, []);

  // Clean OAuth return query params from URL without triggering extra renders
  useEffect(() => {
    if (typeof window === "undefined" || !initialOAuth.shouldOpen) return;
    const cleanUrl = `${window.location.pathname}${window.location.hash || ""}`;
    window.history.replaceState(null, "", cleanUrl);
  }, [initialOAuth.shouldOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setPortalActive(!mq.matches);
    syncPreference();
    mq.addEventListener("change", syncPreference);
    return () => mq.removeEventListener("change", syncPreference);
  }, []);

  function handleOpenApply(roleId) {
    if (roleId) {
      setSelectedRoleId(roleId);
      setDialogRoleId(roleId);
    } else {
      setDialogRoleId("");
    }
    setDialogOpen(true);
  }

  const handlePortalProgress = useCallback((p) => {
    const header = headerRef.current;
    if (!header) return;
    if (p === null) {
      header.style.removeProperty("opacity");
      header.style.removeProperty("visibility");
      header.style.removeProperty("pointer-events");
      return;
    }
    const headerOpacity = p <= 0.88 ? 0 : Math.min(1, (p - 0.88) / 0.1);
    header.style.opacity = String(headerOpacity);
    header.style.visibility = headerOpacity > 0.01 ? "visible" : "hidden";
    header.style.pointerEvents = headerOpacity >= 0.9 ? "auto" : "none";
  }, []);

  const handlePortalComplete = useCallback(() => {
    setPortalDismissed(true);
  }, []);

  return (
    <div id="top" data-page="event-recruitment" className="min-h-dvh">
      <a href="#event-main" className="skip-link">
        Skip to recruitment content
      </a>

      <EventHeader
        headerRef={headerRef}
        portalActive={effectivePortalActive}
        hasRegistered={hasRegistered}
        onOpenApply={() => handleOpenApply()}
      />

      <main id="event-main">
        {/* Scroll-to-enter INFILTRACIÓN portal revealing the Hero */}
        <InfiltrationPortal
          portalActive={effectivePortalActive}
          onPortalProgress={handlePortalProgress}
          onPortalComplete={handlePortalComplete}
          resetScrollOnMount={resetScrollOnMount}
        >
          {/* Hero Section — locked to exactly one viewport frame with the 4rem header */}
          <section
            id="mission"
            aria-labelledby="event-hero-heading"
            data-component="event-hero"
            className="relative flex min-h-[calc(100svh-4rem)] scroll-mt-16 items-stretch overflow-hidden py-8 lg:h-[calc(100svh-4rem)] lg:py-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/4 left-1/4 -z-10 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ED2338]/12 blur-[140px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 -z-10 h-[380px] w-[380px] rounded-full bg-zinc-800/20 blur-[130px]"
            />
            <div
              aria-hidden="true"
              className="bg-grid-pattern pointer-events-none absolute inset-0 -z-10 opacity-30"
            />

            <div className="mx-auto flex w-full max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10">
                <div className="flex flex-col items-start lg:col-span-6 lg:h-full">
                  <div className="w-full lg:my-auto">
                    {/* Expanded Hero Headline */}
                    <h1 id="event-hero-heading" className="ev-hero-title ev-hero-pop ev-hero-pop-1">
                      {RECRUITMENT_HERO.headlineLines.map((line) => (
                        <span
                          key={line.text}
                          className={`ev-hero-line ${
                            line.accent ? "ev-hero-emphasis" : ""
                          }`}
                        >
                          {line.text}
                        </span>
                      ))}
                    </h1>

                    <div className="ev-hero-pop ev-hero-pop-2 mt-5">
                      <p className="max-w-lg text-base leading-relaxed text-[#F0EDE5]/85 sm:text-[17px]">
                        {RECRUITMENT_HERO.lead}
                      </p>
                      <p className="mt-1.5 text-base font-medium text-[#F0EDE5] sm:text-[17px]">
                        {RECRUITMENT_HERO.leadEmphasis}
                      </p>
                    </div>
                  </div>

                  {/* Rounded Pill CTAs — anchored near bottom of the single hero frame */}
                  <div className="ev-hero-pop ev-hero-pop-3 mt-7 flex flex-wrap items-center gap-3.5 lg:mt-auto lg:pt-4">
                    <button
                      type="button"
                      onClick={() => handleOpenApply()}
                      data-part="hero-primary-cta"
                      className="ev-btn-primary inline-flex cursor-pointer items-center gap-2.5 rounded-full px-7 py-3.5 text-[15px]"
                    >
                      {hasRegistered ? (
                        <>
                          <QrCode className="h-4 w-4" aria-hidden="true" />
                          <span>Your QR</span>
                        </>
                      ) : (
                        <>
                          <span>{RECRUITMENT_HERO.primaryCta}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </>
                      )}
                    </button>

                    <a
                      href="#plan"
                      className="ev-btn-glass inline-flex items-center gap-2.5 rounded-full px-5 py-3.5 text-[15px]"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ED2338]/20 text-[#ED2338]">
                        <Play className="ml-0.5 h-3 w-3" aria-hidden="true" />
                      </span>
                      <span>{RECRUITMENT_HERO.secondaryCta}</span>
                    </a>
                  </div>
                </div>

                <div className="ev-hero-pop ev-hero-pop-art lg:col-span-6 lg:flex lg:items-center lg:justify-center">
                  <HeistMaskDossier />
                </div>
              </div>
            </div>
          </section>
        </InfiltrationPortal>

        {/* Slanted Cardinal Red Ticker */}
        <EventMarquee />

        {/* Section 01: 7 Recruitment Domains */}
        <CrewRolesSection
          selectedRoleId={selectedRoleId}
          onSelectRole={setSelectedRoleId}
          onApplyForRole={handleOpenApply}
        />

        {/* Section 02: The Masterplan */}
        <MasterplanSection />

        {/* Section 03: Join the KCF Team */}
        <JoinKcfSection
          hasRegistered={hasRegistered}
          onOpenApply={() => handleOpenApply()}
        />

        {/* Section 04: Minimalist Q&A */}
        <RecruitmentFaqSection />
      </main>

      <Footer />

      <ApplicationDialog
        open={dialogOpen}
        roleId={dialogRoleId}
        onRoleChange={(nextRole) => {
          setDialogRoleId(nextRole);
          if (nextRole) setSelectedRoleId(nextRole);
        }}
        initialAuthError={authErrorCode}
        onClearAuthError={() => setAuthErrorCode("")}
        onRegistrationChange={setHasRegistered}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  );
}
