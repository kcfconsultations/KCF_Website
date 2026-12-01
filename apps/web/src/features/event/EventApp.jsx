import React, { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import "./styles/event.css";
import { EVENT_BASE_PATH, eventRouteManifest } from "./event.manifest.js";
import RecruitmentPage from "./pages/RecruitmentPage.jsx";
import EventDashboardPage from "./pages/EventDashboardPage.jsx";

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
        <Route path="/event/dashboard" element={<EventDashboardPage />} />
        <Route path="/event/dashboard/*" element={<EventDashboardPage />} />
        <Route path="/event/*" element={<Navigate to="/event" replace />} />
      </Routes>
    </div>
  );
}
