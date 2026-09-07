import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { NOT_FOUND_META, ROUTES_BY_PATH, SITE, absoluteUrl } from '../config/site.js';
import { createStructuredData } from '../lib/seo.js';

function setMeta(selector, attribute, value) {
  const element = document.head.querySelector(selector);
  if (element) element.setAttribute(attribute, value);
}

export default function RouteSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const route = ROUTES_BY_PATH[pathname] ?? NOT_FOUND_META;
    const pageUrl = route.path ? absoluteUrl(route.path) : null;

    document.title = route.title;
    setMeta('meta[name="description"]', 'content', route.description);
    setMeta('meta[name="robots"]', 'content', route.robots ?? 'index, follow, max-image-preview:large');
    setMeta('meta[property="og:title"]', 'content', route.title);
    setMeta('meta[property="og:description"]', 'content', route.description);
    setMeta('meta[name="twitter:title"]', 'content', route.title);
    setMeta('meta[name="twitter:description"]', 'content', route.description);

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
      structuredData.textContent = route.path ? JSON.stringify(createStructuredData(route)) : '';
    }
  }, [pathname]);

  return null;
}
