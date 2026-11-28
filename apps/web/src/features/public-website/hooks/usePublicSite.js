import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useEntries } from '../content/ContentProvider.jsx';
import {
  MEMBERS_COMING_SOON_META,
  NOT_FOUND_META,
  PRIVACY_POLICY_META,
  TERMS_OF_SERVICE_META,
} from '../config/site.js';

/**
 * Custom hook providing public site state, routing metadata, and navigation handlers.
 * Mirrors the useAdminWorkspace pattern from the admin feature.
 */
export function usePublicSite() {
  const [appState, setAppState] = useState('loading_rupee');
  const pages = useEntries('page');
  const mainRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const previousPath = useRef(location.pathname);

  const finishRupeeIntro = useCallback(() => setAppState('logo_fade'), []);
  const finishLogoIntro = useCallback(() => setAppState('interactive'), []);

  const canView = useCallback(
    (path) => pages.some((p) => p.path === path && p.enabled),
    [pages],
  );

  const activeRoute =
    location.pathname === MEMBERS_COMING_SOON_META.path
      ? MEMBERS_COMING_SOON_META
      : location.pathname === PRIVACY_POLICY_META.path
        ? PRIVACY_POLICY_META
        : location.pathname === TERMS_OF_SERVICE_META.path
          ? TERMS_OF_SERVICE_META
          : pages.find((p) => p.path === location.pathname && p.enabled) ?? NOT_FOUND_META;

  useEffect(() => {
    const routeChanged = previousPath.current !== location.pathname;
    if (routeChanged) {
      mainRef.current?.focus({ preventScroll: true });
      previousPath.current = location.pathname;
    }

    if (location.hash) {
      const anchor = document.getElementById(location.hash.slice(1));
      anchor?.scrollIntoView({ behavior: 'smooth' });
    } else if (routeChanged) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location.pathname, location.hash]);

  const openJoinEventForm = useCallback(() => {}, []);

  const openContact = useCallback(() => {
    navigate('/connect');
  }, [navigate]);

  const handleExplorePillars = useCallback(() => {
    if (location.pathname !== '/') {
      navigate('/#about-section');
    } else {
      const el =
        document.getElementById('about-section') ||
        document.getElementById('domains-section') ||
        document.getElementById('focus');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.pathname, navigate]);

  return {
    appState,
    finishRupeeIntro,
    finishLogoIntro,
    activeRoute,
    canView,
    mainRef,
    openJoinEventForm,
    openContact,
    handleExplorePillars,
  };
}

export default usePublicSite;
