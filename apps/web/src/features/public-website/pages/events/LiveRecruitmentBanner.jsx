import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { LIVE_RECRUITMENT_BANNER } from "./events-data.js";

function ActionLink({ url, label, className }) {
  const isInternal = url.startsWith("/");
  if (isInternal) {
    return (
      <Link to={url} className={className}>
        <span>{label}</span>
        <ArrowRight
          className="h-4 w-4 transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        />
      </Link>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      <span>{label}</span>
      <ArrowRight
        className="h-4 w-4 transition-transform group-hover:translate-x-1"
        aria-hidden="true"
      />
    </a>
  );
}

/**
 * Live recruitment banner rendered in Section 1 of /events whenever an event
 * or recruitment cycle is active. Anchors the CTA button directly over the
 * bottom-right corner of the artwork.
 */
export default function LiveRecruitmentBanner({ event }) {
  const targetUrl = event?.registerUrl || LIVE_RECRUITMENT_BANNER.ctaUrl;
  const ctaLabel = event?.ctaLabel || LIVE_RECRUITMENT_BANNER.ctaLabel;
  const bannerImage = event?.bannerImage || LIVE_RECRUITMENT_BANNER;

  return (
    <article
      data-component="live-event-card"
      aria-label={event?.title || LIVE_RECRUITMENT_BANNER.title}
      className="relative w-full aspect-[3712/1152] rounded-xl sm:rounded-2xl border border-red-500/30 bg-[#0b090c] overflow-hidden shadow-2xl"
    >
      <img
        src={bannerImage.src}
        alt={bannerImage.alt}
        width={bannerImage.width}
        height={bannerImage.height}
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover object-center select-none"
      />

      {/* Subtle bottom-right scrim + solid CTA button positioned over the corner watermark */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-12 sm:h-20 bg-gradient-to-t from-black/55 to-transparent"
        aria-hidden="true"
      />

      <div className="absolute bottom-1.5 right-1.5 sm:bottom-2.5 sm:right-2.5 md:bottom-3.5 md:right-3 z-10">
        <ActionLink
          url={targetUrl}
          label={ctaLabel}
          className="group inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-md sm:rounded-lg ev-cta-primary px-2.5 py-1 sm:px-4 sm:py-2 md:px-6 md:py-3 text-[10px] sm:text-xs md:text-sm font-semibold uppercase tracking-wider shadow-[0_8px_24px_rgba(0,0,0,0.75)]"
        />
      </div>
    </article>
  );
}
