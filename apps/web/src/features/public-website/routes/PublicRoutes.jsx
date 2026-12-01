import React from 'react';
import { Route, Routes } from 'react-router-dom';
import HomePage from '../pages/home/HomePage.jsx';
import EventsPage from '../pages/events/EventsPage.jsx';
import ConnectPage from '../pages/connect/ConnectPage.jsx';
import PrivacyPolicyPage from '../pages/privacy/PrivacyPolicyPage.jsx';
import TermsOfServicePage from '../pages/terms/TermsOfServicePage.jsx';
import NotFoundPage from '../pages/not-found/NotFoundPage.jsx';
import MembersPage from '../pages/members/MembersPage.jsx';

/**
 * PublicRoutes
 * Central route table for all public-facing views.
 * Parallels AdminRoutes.jsx in the admin feature.
 */
export default function PublicRoutes({ siteState }) {
  const { canView, openJoinEventForm, openContact, handleExplorePillars } = siteState;

  return (
    <Routes>
      <Route
        path="/"
        element={
          <HomePage
            onExplorePillars={handleExplorePillars}
            onOpenJoin={openJoinEventForm}
            onOpenContact={openContact}
          />
        }
      />
      <Route path="/events" element={<EventsPage />} />
      <Route
        path="/members"
        element={
          canView('/members') ? <MembersPage /> : <NotFoundPage />
        }
      />
      <Route
        path="/connect"
        element={
          canView('/connect') ? <ConnectPage /> : <NotFoundPage />
        }
      />
      <Route path="/privacy" element={<PrivacyPolicyPage />} />
      <Route path="/terms" element={<TermsOfServicePage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
