/**
 * Static event catalog for the public /events page.
 *
 * Designed as a clean, dashboard-ready structure:
 * - Swap `LIVE_EVENTS` entries (or enable CMS `site.eventCta`) when a registration opens.
 */

export const LIVE_RECRUITMENT_BANNER = {
  title: "KCF Recruitment Is Live",
  ctaLabel: "Join the crew",
  ctaUrl: "https://recruitment.kcfkiit.in",
  src: "https://res.cloudinary.com/lqdn4r4o/image/upload/v1796135229/kcf/events/recruitment-live-banner.webp",
  alt: "KCF Recruitment Is Live banner",
  width: 3712,
  height: 1152,
};

// Keep an entry here while recruitment is live; set back to [] to show the standby card.
export const LIVE_EVENTS = [
  {
    id: "kcf-recruitment",
    slug: "kcf-recruitment",
    title: LIVE_RECRUITMENT_BANNER.title,
    registerUrl: LIVE_RECRUITMENT_BANNER.ctaUrl,
    ctaLabel: LIVE_RECRUITMENT_BANNER.ctaLabel,
  },
];

export const STANDBY_MESSAGE =
  "No events are currently live for registration.";

export const PAST_EVENTS = [
  {
    id: "katadigm-1",
    slug: "katadigm-1-0",
    category: "conclaves",
    categoryLabel: "Case Conclave",
    editionShort: "1.0",
    metaLine: "KCF KIIT",
    dateLabel: "Inaugural Edition",
    title: "Katadigm 1.0",
    subtitle: "Inaugural Case Study & Strategy Presentation Competition",
    summary:
      "KCF's flagship case study contest challenged teams to analyze structured business cases, solve assigned strategic questions, and defend their solution decks live before a judging panel.",
    highlights: [
      { id: "format", label: "Case Study Contest", icon: "briefcase" },
      { id: "teams", label: "Team Solution Decks", icon: "users" },
      { id: "judges", label: "Live Judge Presentations", icon: "award" },
    ],
    // Left-side featured photo (Main.jpeg)
    heroImage: {
      src: "https://res.cloudinary.com/lqdn4r4o/image/upload/v1796067671/kcf/events/katadigm-1/main.jpg",
      alt: "Katadigm 1.0 main event photograph",
      width: 1600,
      height: 1066,
    },
    // Complete 5-photo Vault library (Main.jpeg + 4 gallery photos)
    gallery: [
      {
        id: "frame-00",
        src: "https://res.cloudinary.com/lqdn4r4o/image/upload/v1796067671/kcf/events/katadigm-1/main.jpg",
        alt: "Katadigm 1.0 main event photograph",
        width: 1600,
        height: 1066,
      },
      {
        id: "frame-01",
        src: "https://res.cloudinary.com/lqdn4r4o/image/upload/v1796067672/kcf/events/katadigm-1/speech.jpg",
        alt: "Katadigm 1.0 keynote and speaker address",
        width: 1345,
        height: 897,
      },
      {
        id: "frame-02",
        src: "https://res.cloudinary.com/lqdn4r4o/image/upload/v1796067674/kcf/events/katadigm-1/team.jpg",
        alt: "Katadigm 1.0 organizing team and participants",
        width: 4160,
        height: 3120,
      },
      {
        id: "frame-03",
        src: "https://res.cloudinary.com/lqdn4r4o/image/upload/v1796067674/kcf/events/katadigm-1/session-1.jpg",
        alt: "Katadigm 1.0 case presentation session",
        width: 1548,
        height: 1032,
      },
      {
        id: "frame-04",
        src: "https://res.cloudinary.com/lqdn4r4o/image/upload/v1796067676/kcf/events/katadigm-1/session-2.jpg",
        alt: "Katadigm 1.0 judging and finalist showcase",
        width: 922,
        height: 1032,
      },
    ],
    // Detailed dossier content shown when a visitor opens "View Event Details & Format"
    dossier: {
      overview:
        "Katadigm 1.0 was built to replicate the rigor of real-world management consulting engagements. Rather than relying on surface-level slides, every participating team received structured business cases with focused problem questions and had to translate their analysis into a cohesive, judge-ready strategic pitch.",
      stages: [
        {
          step: "01",
          title: "Case Assignment & Problem Scoping",
          detail:
            "Teams were provided with curated business case scenarios and targeted analytical questions to diagnose root causes and strategic constraints.",
        },
        {
          step: "02",
          title: "Solution Architecture & Deck Building",
          detail:
            "Participants synthesized structured recommendations, backed their hypotheses with logical frameworks, and organized a clear narrative addressing every case question.",
        },
        {
          step: "03",
          title: "Live Showcase & Judge Defense",
          detail:
            "Teams pitched their proposed solutions directly to the judging panel, defending feasibility, prioritization, and business impact during live Q&A.",
        },
      ],
      evaluationCriteria: [
        "Problem Structuring & Clarity",
        "Depth of Case Question Coverage",
        "Practicality & Execution Roadmap",
        "Presentation Delivery & Q&A Defense",
      ],
    },
  },
];
