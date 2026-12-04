import React, { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import "./styles/event.css";
import {
  EVENT_BASE_PATH,
  EVENT_PUBLIC_ORIGIN,
  eventPath,
  eventRouteManifest,
  isEventHost,
  MAIN_SITE_HOST,
} from "./event.manifest.js";
import RecruitmentPage from "./pages/RecruitmentPage.jsx";

const EventDashboardPage = lazy(() => import("./pages/EventDashboardPage.jsx"));
const EventDashboardLoginPage = lazy(
  () => import("./pages/EventDashboardLoginPage.jsx"),
);

function EventRouteHead() {
  const { pathname } = useLocation();

  useEffect(() => {
    const dashboardPrefix = eventPath("dashboard");
    const isDashboard =
      pathname === dashboardPrefix ||
      pathname.startsWith(`${dashboardPrefix}/`) ||
      pathname.startsWith(`${EVENT_BASE_PATH}/dashboard`);
    document.title = isDashboard
      ? "Recruitment Dashboard | KCF KIIT"
      : eventRouteManifest.title;

    const descriptionMeta = document.head.querySelector(
      'meta[name="description"]',
    );
    if (descriptionMeta && eventRouteManifest.description) {
      descriptionMeta.setAttribute("content", eventRouteManifest.description);
    }

    const robotsMeta = document.head.querySelector('meta[name="robots"]');
    if (robotsMeta && eventRouteManifest.robots) {
      robotsMeta.setAttribute("content", eventRouteManifest.robots);
    }
  }, [pathname]);

  return null;
}

function DashboardFallback() {
  return (
    <div
      data-page="event-dashboard"
      className="flex min-h-dvh items-center justify-center bg-[var(--ev-dash-canvas)] text-sm text-[var(--ev-dash-muted)]"
    >
      <main id="event-dashboard-main">Loading Event Operations Console…</main>
    </div>
  );
}

/**
 * EventApp
 * Isolated microsite root for `recruitment.kcfkiit.in` (`/` and `/*`) and
 * `/event` (local dev / legacy redirects).
 * Owns its own scoped styles, document metadata, and nested routes so the
 * entire `features/event/` directory can be taken down or replaced cleanly.
 */
export default function EventApp() {
  const onSubdomain = isEventHost();

  // In production, forward legacy `https://kcfkiit.in/event*` visits to the
  // dedicated recruitment subdomain while preserving path, query, and hash.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hostname.toLowerCase() !== MAIN_SITE_HOST) return;
    const stripped = window.location.pathname.replace(/^\/event(?=\/|$)/, "") || "/";
    const target = `${EVENT_PUBLIC_ORIGIN}${stripped}${window.location.search}${window.location.hash}`;
    window.location.replace(target);
  }, []);

  const dashboardLoginEl = (
    <Suspense fallback={<DashboardFallback />}>
      <EventDashboardLoginPage />
    </Suspense>
  );
  const dashboardEl = (
    <Suspense fallback={<DashboardFallback />}>
      <EventDashboardPage />
    </Suspense>
  );

  return (
    <div data-component="event-microsite" className="kcf-event">
      <EventRouteHead />
      <Routes>
        {onSubdomain ? (
          <>
            <Route path="/" element={<RecruitmentPage />} />
            <Route path="/dashboard/login" element={dashboardLoginEl} />
            <Route path="/dashboard" element={dashboardEl} />
            <Route path="/dashboard/*" element={dashboardEl} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        ) : (
          <>
            <Route path="/event" element={<RecruitmentPage />} />
            <Route path="/event/dashboard/login" element={dashboardLoginEl} />
            <Route path="/event/dashboard" element={dashboardEl} />
            <Route path="/event/dashboard/*" element={dashboardEl} />
            <Route path="/event/*" element={<Navigate to="/event" replace />} />
          </>
        )}
      </Routes>
    </div>
  );
}
