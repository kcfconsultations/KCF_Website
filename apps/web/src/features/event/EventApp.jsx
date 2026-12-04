import React, { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import "./styles/event.css";
import {
  EVENT_BASE_PATH,
  EVENT_PUBLIC_ORIGIN,
  eventPath,
  eventRouteManifest,
  isEventHost,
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
    const title = isDashboard
      ? "Recruitment Dashboard | KCF KIIT"
      : eventRouteManifest.title;
    const description = eventRouteManifest.description || "";
    const canonicalHref = isEventHost()
      ? `${EVENT_PUBLIC_ORIGIN}${pathname === "/" ? "/" : pathname}`
      : "";

    document.title = title;

    const setMeta = (selector, attr, value) => {
      if (!value) return;
      const el = document.head.querySelector(selector);
      if (el) el.setAttribute(attr, value);
    };

    setMeta('meta[name="description"]', "content", description);
    setMeta('meta[name="robots"]', "content", eventRouteManifest.robots);
    setMeta('meta[property="og:title"]', "content", title);
    setMeta('meta[property="og:description"]', "content", description);
    setMeta('meta[name="twitter:title"]', "content", title);
    setMeta('meta[name="twitter:description"]', "content", description);
    if (canonicalHref) {
      setMeta('link[rel="canonical"]', "href", canonicalHref);
      setMeta('meta[property="og:url"]', "content", canonicalHref);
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
