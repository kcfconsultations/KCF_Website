import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  MEMBERS_COMING_SOON_META,
  NOT_FOUND_META,
  PRIVACY_POLICY_META,
  TERMS_OF_SERVICE_META,
} from '../config/site.js';
import { useEntries, useSite } from '../content/ContentProvider.jsx';
import { createStructuredData } from '../lib/seo.js';

function setMeta(selector, attribute, value) {
  const element = document.head.querySelector(selector);
  if (element) element.setAttribute(attribute, value);
}

export default function RouteSeo() {
  const SITE = useSite();
  const pages = useEntries('page');
  const { pathname } = useLocation();

  useEffect(() => {
    const route =
      pathname === MEMBERS_COMING_SOON_META.path
        ? MEMBERS_COMING_SOON_META
        : pathname === PRIVACY_POLICY_META.path
          ? PRIVACY_POLICY_META
          : pathname === TERMS_OF_SERVICE_META.path
            ? TERMS_OF_SERVICE_META
            : pages.find((p) => p.path === pathname && p.enabled) ?? NOT_FOUND_META;
    const pageUrl = route.path ? new URL(route.path, SITE.url + '/').href : null;

    document.title = route.title;
    setMeta('meta[name="description"]', 'content', route.description);
    setMeta(
      'meta[name="robots"]',
      'content',
      route.robots ?? 'index, follow, max-image-preview:large',
    );
    setMeta('meta[property="og:title"]', 'content', route.title);
    setMeta('meta[property="og:description"]', 'content', route.description);
    setMeta('meta[name="twitter:title"]', 'content', route.title);
    setMeta('meta[name="twitter:description"]', 'content', route.description);

    setMeta(
      'meta[property="og:image"]',
      'content',
      new URL(route.socialImageUrl || SITE.socialImageUrl, SITE.url + '/').href,
    );
    setMeta(
      'meta[name="twitter:image"]',
      'content',
      route.socialImageUrl || SITE.socialImageUrl,
    );
    const canonical = document.head.querySelector('link[rel="canonical"]');
    if (pageUrl) {
      canonical?.setAttribute('href', pageUrl);
      setMeta('meta[property="og:url"]', 'content', pageUrl);
    } else {
      canonical?.removeAttribute('href');
      setMeta('meta[property="og:url"]', 'content', `${SITE.url}${pathname}`);
    }

    const structuredData = document.getElementById('route-structured-data');
    if (structuredData) {
      structuredData.textContent = route.path
        ? JSON.stringify(createStructuredData(route, SITE))
        : '';
    }
  }, [pathname, SITE, pages]);

  return null;
}
