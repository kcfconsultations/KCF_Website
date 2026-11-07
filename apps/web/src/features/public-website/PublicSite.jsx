import React from 'react';
import usePublicSite from './hooks/usePublicSite.js';
import PublicShell from './layout/PublicShell.jsx';
import PublicRoutes from './routes/PublicRoutes.jsx';

/**
 * PublicSite
 * Top-level application coordinator for the public website.
 * Parallels AdminApp.jsx by delegating state to usePublicSite,
 * chrome/layout to PublicShell, and route mapping to PublicRoutes.
 */
export default function PublicSite() {
  const siteState = usePublicSite();

  return (
    <PublicShell siteState={siteState}>
      <PublicRoutes siteState={siteState} />
    </PublicShell>
  );
}
