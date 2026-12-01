import React, { useMemo, useState } from "react";
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  Award,
  Briefcase,
  Calendar,
  LayoutGrid,
  List,
  Users,
} from "lucide-react";
import TitleUnderline from "../../components/TitleUnderline.jsx";
import {
  useEventEnabled,
  useSite,
} from "../../content/ContentProvider.jsx";
import {
  LIVE_EVENTS,
  PAST_EVENTS,
  STANDBY_MESSAGE,
} from "./events-data.js";
import EventDossierDialog from "./EventDossierDialog.jsx";
import LiveRecruitmentBanner from "./LiveRecruitmentBanner.jsx";
import "./events.css";

const HIGHLIGHT_ICONS = {
  briefcase: Briefcase,
  users: Users,
  award: Award,
  calendar: Calendar,
};

export default function EventsPage() {
  const site = useSite();
  const cmsEventEnabled = useEventEnabled();
  const [viewMode, setViewMode] = useState("panoramic");
  const [activeDossier, setActiveDossier] = useState(null);
  const [selectedFrameIdx, setSelectedFrameIdx] = useState(0);

  // Combine static live events with an active CMS event CTA if configured.
  const activeLiveEvents = useMemo(() => {
    if (LIVE_EVENTS.length > 0) return LIVE_EVENTS;
    if (cmsEventEnabled && site.eventCta?.url) {
      return [
        {
          id: "cms-live-event",
          slug: "live-registration",
          title: site.eventCta.label || "KCF Recruitment Is Live",
          registerUrl: site.eventCta.url,
          ctaLabel: "Join the crew",
        },
      ];
    }
    return [];
  }, [cmsEventEnabled, site.eventCta]);

  const openDossier = (event, frameIndex = 0) => {
    setSelectedFrameIdx(frameIndex);
    setActiveDossier(event);
  };

  return (
    <div
      data-page="events"
      data-component="events-page"
      className="min-h-screen text-zinc-100 relative isolate overflow-x-clip pt-[4.5rem] pb-6 sm:pb-8"
    >
      {/* Ambient Crimson Glow Scrim (matches Stitch directory atmosphere) */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-36 right-1/4 h-[460px] w-[460px] rounded-full bg-red-600/10 blur-[140px]" />
        <div className="absolute top-96 -left-32 h-[400px] w-[400px] rounded-full bg-red-900/15 blur-[150px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col gap-2.5">
        {/* ===================================================================
            HEADER BAR
            =================================================================== */}
        <header className="flex flex-col items-start gap-1">
          <div className="flex flex-col max-w-4xl">
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[2.45rem] font-semibold tracking-tight leading-[1.08] text-white">
              Events &amp; Live{" "}
              <span className="text-public-accent">Registrations</span>
            </h1>
            <TitleUnderline />
            <p className="mt-1 text-sm sm:text-base text-zinc-300 leading-snug">
              Register for upcoming KCF consulting events and competitions, or
              explore past case conclaves and archived event dossiers.
            </p>
          </div>
        </header>

        {/* ===================================================================
            SECTION 1: LIVE REGISTRATIONS (Live Card OR Greyed-Out Standby)
            =================================================================== */}
        <section
          aria-label="Live registrations"
          data-section="live-registrations"
          className="flex flex-col gap-3 w-full"
        >

          {activeLiveEvents.length > 0 ? (
            <div className="space-y-4">
              {activeLiveEvents.map((liveEvent) => (
                <LiveRecruitmentBanner key={liveEvent.id} event={liveEvent} />
              ))}
            </div>
          ) : (
            /* Greyed-out centered standby card when no event is live */
            <div
              data-component="standby-event-card"
              className="w-full min-h-[220px] sm:min-h-[240px] rounded-xl border border-zinc-800/80 bg-zinc-900/45 px-6 py-12 sm:py-16 flex flex-col items-center justify-center text-center gap-4 text-zinc-400 select-none"
            >
              <svg
                className="h-20 w-24 sm:h-24 sm:w-28 shrink-0 text-zinc-500"
                aria-hidden="true"
                viewBox="0 0 96 76"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Subtle orbital radar ring */}
                <circle
                  cx="48"
                  cy="38"
                  r="33"
                  stroke="currentColor"
                  strokeOpacity="0.18"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
                <circle
                  cx="48"
                  cy="38"
                  r="25"
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeWidth="1"
                />

                {/* Calendar / Mandate frame */}
                <rect
                  x="22"
                  y="16"
                  width="52"
                  height="44"
                  rx="7"
                  fill="#18181b"
                  fillOpacity="0.6"
                  stroke="currentColor"
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                />
                {/* Calendar header bar */}
                <path
                  d="M22 27.5H74"
                  stroke="currentColor"
                  strokeOpacity="0.4"
                  strokeWidth="1.25"
                />
                {/* Calendar binding rings */}
                <path
                  d="M35 12V20M61 12V20"
                  stroke="currentColor"
                  strokeOpacity="0.7"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
                {/* Muted schedule grid dots */}
                <circle cx="34" cy="36" r="1.75" fill="currentColor" fillOpacity="0.35" />
                <circle cx="43" cy="36" r="1.75" fill="currentColor" fillOpacity="0.35" />
                <circle cx="52" cy="36" r="1.75" fill="currentColor" fillOpacity="0.35" />
                <circle cx="34" cy="45" r="1.75" fill="currentColor" fillOpacity="0.25" />
                <circle cx="43" cy="45" r="1.75" fill="currentColor" fillOpacity="0.25" />

                {/* Dormant / No-live-events badge */}
                <circle
                  cx="66"
                  cy="52"
                  r="11"
                  fill="#141418"
                  stroke="currentColor"
                  strokeOpacity="0.6"
                  strokeWidth="1.5"
                />
                <path
                  d="M62 48L70 56M70 48L62 56"
                  stroke="currentColor"
                  strokeOpacity="0.75"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              <p className="text-sm sm:text-base text-zinc-400">
                {STANDBY_MESSAGE}
              </p>
            </div>
          )}
        </section>

        {/* ===================================================================
            SECTION 2: PAST EVENTS · ARCHIVED VAULT
            =================================================================== */}
        <section
          id="past-events"
          aria-labelledby="past-events-heading"
          data-section="past-events"
          className="flex flex-col gap-2.5 w-full scroll-mt-24"
        >
          {/* Section Bar with Panoramic / Compact View Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="past-events-heading"
              className="ev-kicker text-zinc-300 flex items-center gap-2"
            >
              <Archive className="h-4 w-4 text-zinc-400" aria-hidden="true" />
              <span>
                PAST EVENTS · {String(PAST_EVENTS.length).padStart(2, "0")}{" "}
                ARCHIVED
              </span>
            </h2>

            <div
              role="group"
              aria-label="Past events layout"
              className="inline-flex items-center gap-1 rounded-lg ev-card-lowest p-1"
            >
              <button
                type="button"
                aria-pressed={viewMode === "panoramic"}
                onClick={() => setViewMode("panoramic")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 ev-micro transition-colors cursor-pointer ${
                  viewMode === "panoramic"
                    ? "bg-[#242329] text-white border border-white/10"
                    : "text-zinc-400 hover:text-zinc-100 border border-transparent"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Panoramic</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "compact"}
                onClick={() => setViewMode("compact")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 ev-micro transition-colors cursor-pointer ${
                  viewMode === "compact"
                    ? "bg-[#242329] text-white border border-white/10"
                    : "text-zinc-400 hover:text-zinc-100 border border-transparent"
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Compact</span>
              </button>
            </div>
          </div>

          {viewMode === "panoramic" ? (
            /* FULL-WIDTH 3-ZONE PANORAMIC CARDS */
            <div className="space-y-4">
              {PAST_EVENTS.map((event) => {
                const libraryTiles = event.gallery.slice(1, 5);
                return (
                  <article
                    key={event.id}
                    data-component="past-event-panoramic"
                    data-event={event.slug}
                    aria-labelledby={`event-title-${event.id}`}
                    className="w-full rounded-2xl ev-card-low p-4 sm:p-5 lg:p-3.5 grid grid-cols-1 lg:grid-cols-12 gap-5 shadow-2xl relative overflow-hidden"
                  >
                    <div
                      className="pointer-events-none absolute -top-32 right-12 h-80 w-80 rounded-full bg-red-600/10 blur-[130px]"
                      aria-hidden="true"
                    />

                    {/* ZONE 1: Left 3 Columns — Main Event Photo */}
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={`Open ${event.title} photo vault`}
                      onClick={() => openDossier(event, 0)}
                      className="lg:col-span-3 rounded-xl ev-poster-frame relative overflow-hidden min-h-[190px] lg:min-h-[168px] shadow-inner group cursor-pointer text-left"
                    >
                      <img
                        src={event.heroImage.src}
                        alt={event.heroImage.alt}
                        width={event.heroImage.width}
                        height={event.heroImage.height}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>

                    {/* ZONE 2: Center 6 Columns — Narrative, Scope, Badges & Action */}
                    <div className="lg:col-span-6 flex flex-col justify-between gap-3 relative z-10">
                      <div className="flex flex-col gap-1">
                        <span className="ev-micro text-[#ffb4ac]">
                          {event.metaLine}
                        </span>
                        <h3
                          id={`event-title-${event.id}`}
                          className="font-heading text-xl sm:text-2xl font-semibold text-white tracking-tight"
                        >
                          {event.title}
                        </h3>
                        <p className="font-heading text-sm sm:text-base text-[#ffb4ac]/90 font-medium">
                          {event.subtitle}
                        </p>

                        {/* KCF Signature Cardinal Bar */}
                        <div
                          className="my-1 h-[3px] w-8 rounded-full bg-public-accent"
                          aria-hidden="true"
                        />

                        <p className="text-sm text-zinc-300 leading-snug">
                          {event.summary}
                        </p>
                      </div>

                      {/* Competition Format Highlight Chips */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {event.highlights.map((item) => {
                          const Icon = HIGHLIGHT_ICONS[item.icon] || Briefcase;
                          return (
                            <span
                              key={item.id}
                              className="inline-flex items-center gap-1.5 rounded-lg ev-card-mid px-2.5 py-1 text-xs font-medium text-zinc-200"
                            >
                              <Icon
                                className="h-3.5 w-3.5 text-[#ffb4ac]"
                                aria-hidden="true"
                              />
                              <span>{item.label}</span>
                            </span>
                          );
                        })}
                      </div>

                      {/* Primary Dossier CTA */}
                      <div>
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          onClick={() => openDossier(event, 0)}
                          className="group inline-flex items-center justify-center gap-2 rounded-lg ev-cta-primary px-4 py-2 ev-kicker shadow-md cursor-pointer"
                        >
                          <span>VIEW EVENT DETAILS &amp; FORMAT</span>
                          <ArrowRight
                            className="h-4 w-4 transition-transform group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    {/* ZONE 3: Right 3 Columns — Event Gallery & Documentary Vault */}
                    <div className="lg:col-span-3 rounded-xl ev-card-mid p-2.5 flex flex-col justify-between gap-1.5 relative z-10 shadow-inner">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          onClick={() => openDossier(event, 0)}
                          className="inline-flex items-center gap-1 ev-micro text-white border-b-2 border-red-600 pb-0.5 hover:text-zinc-200 transition-colors cursor-pointer"
                        >
                          <span>VAULT</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      {/* 2x2 Photo Grid (4 tiles, clickable into 5-photo vault modal) */}
                      <div className="grid grid-cols-2 gap-1.5 w-full flex-1">
                        {libraryTiles.map((frame, frameIdx) => (
                          <button
                            key={frame.id}
                            type="button"
                            aria-haspopup="dialog"
                            aria-label={`Open ${frame.alt} from ${event.title}`}
                            onClick={() => openDossier(event, frameIdx + 1)}
                            className="ev-gallery-tile group aspect-[16/10] lg:aspect-[16/9] text-left cursor-pointer"
                          >
                            <img
                              src={frame.src}
                              alt={frame.alt}
                              width={frame.width}
                              height={frame.height}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* COMPACT TABLE / ROW VIEW */
            <div
              data-component="past-events-compact"
              className="w-full rounded-2xl ev-card-low p-4 sm:p-5 shadow-xl flex flex-col gap-3"
            >
              {PAST_EVENTS.map((event) => (
                <article
                  key={event.id}
                  aria-labelledby={`compact-event-title-${event.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl ev-card-mid p-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-12 w-12 shrink-0 rounded-lg bg-[#921517] border border-red-500/35 flex items-center justify-center font-heading text-lg font-bold text-white">
                      {event.editionShort}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          id={`compact-event-title-${event.id}`}
                          className="font-heading text-lg font-semibold text-white"
                        >
                          {event.title}
                        </h3>
                      </div>
                      <p className="text-sm text-zinc-400 truncate">
                        {event.subtitle} · {event.categoryLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="ev-micro text-zinc-400">
                      {event.dateLabel}
                    </span>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => openDossier(event, 0)}
                      className="rounded-lg ev-cta-primary px-4 py-2 ev-micro cursor-pointer"
                    >
                      View Dossier
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Native <dialog> Event Dossier & Photo Vault */}
      <EventDossierDialog
        event={activeDossier}
        selectedFrameIndex={selectedFrameIdx}
        onSelectFrame={setSelectedFrameIdx}
        onClose={() => setActiveDossier(null)}
      />
    </div>
  );
}
