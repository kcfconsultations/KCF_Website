import React from 'react';
import { Route, Routes } from 'react-router-dom';
import HomePage from '../pages/home/HomePage.jsx';
import CasesPage from '../pages/cases/CasesPage.jsx';
import ComingSoonPage from '../pages/coming-soon/ComingSoonPage.jsx';
import ConnectPage from '../pages/connect/ConnectPage.jsx';
import PrivacyPolicyPage from '../pages/privacy/PrivacyPolicyPage.jsx';
import TermsOfServicePage from '../pages/terms/TermsOfServicePage.jsx';
import NotFoundPage from '../pages/not-found/NotFoundPage.jsx';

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
      <Route
        path="/cases"
        element={
          canView('/cases') ? (
            <CasesPage onOpenJoin={openJoinEventForm} />
          ) : (
            <NotFoundPage />
          )
        }
      />
      <Route
        path="/members"
        element={
          canView('/members') ? <ComingSoonPage /> : <NotFoundPage />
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
