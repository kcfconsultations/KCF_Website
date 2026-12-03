import React, { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import "./styles/event.css";
import { EVENT_BASE_PATH, eventRouteManifest } from "./event.manifest.js";
import RecruitmentPage from "./pages/RecruitmentPage.jsx";

const EventDashboardPage = lazy(() => import("./pages/EventDashboardPage.jsx"));
const EventDashboardLoginPage = lazy(
  () => import("./pages/EventDashboardLoginPage.jsx"),
);

function EventRouteHead() {
  const { pathname } = useLocation();

  useEffect(() => {
    const isDashboard = pathname.startsWith(`${EVENT_BASE_PATH}/dashboard`);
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
 * Isolated microsite root for `/event` and `/event/*`.
 * Owns its own scoped styles, document metadata, and nested routes so the
 * entire `features/event/` directory can be replaced cleanly for every event.
 */
export default function EventApp() {
  return (
    <div data-component="event-microsite" className="kcf-event">
      <EventRouteHead />
      <Routes>
        <Route path="/event" element={<RecruitmentPage />} />
        <Route
          path="/event/dashboard/login"
          element={
            <Suspense fallback={<DashboardFallback />}>
              <EventDashboardLoginPage />
            </Suspense>
          }
        />
        <Route
          path="/event/dashboard"
          element={
            <Suspense fallback={<DashboardFallback />}>
              <EventDashboardPage />
            </Suspense>
          }
        />
        <Route
          path="/event/dashboard/*"
          element={
            <Suspense fallback={<DashboardFallback />}>
              <EventDashboardPage />
            </Suspense>
          }
        />
        <Route path="/event/*" element={<Navigate to="/event" replace />} />
      </Routes>
    </div>
  );
}
