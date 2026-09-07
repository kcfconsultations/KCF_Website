export const SITE = Object.freeze({
  name: 'KCF KIIT',
  legalName: 'Katalyst Consulting Forum',
  url: 'https://kcfkiit.in',
  locale: 'en_IN',
  language: 'en-IN',
  email: 'kcf.consultations@gmail.com',
  logoUrl: 'https://kcfkiit.in/kcf-logo.png',
  socialImageUrl: 'https://kcfkiit.in/kcf-social-card.png',
  socialImageWidth: 1200,
  socialImageHeight: 630,
  instagramUrl: 'https://www.instagram.com/kcf_kiit/',
  linkedinUrl: 'https://www.linkedin.com/company/kcf-kiit/',
});

// This is the single route/metadata registry used by React and the static build.
export const ROUTES = Object.freeze({
  home: Object.freeze({
    id: 'home',
    path: '/',
    label: 'Home',
    mainLabel: 'Home',
    title: 'KCF KIIT | Katalyst Consulting Forum',
    description:
      'KCF KIIT, the Katalyst Consulting Forum at KIIT, brings students together for consulting, strategy, problem solving, case competitions, and industry exposure.',
    schemaType: 'WebPage',
  }),
  cases: Object.freeze({
    id: 'cases',
    path: '/cases',
    label: 'Cases',
    mainLabel: 'Consulting cases and simulator',
    title: 'Consulting Cases & Case Simulator | KCF KIIT',
    description:
      'Practice consulting decisions with KCF KIIT case simulations and explore student-focused strategy case studies across industries.',
    schemaType: 'CollectionPage',
  }),
  members: Object.freeze({
    id: 'members',
    path: '/members',
    label: 'Members',
    mainLabel: 'Members and leadership',
    title: 'Members & Leadership | KCF KIIT',
    description:
      'Explore the KCF KIIT members and leadership preview, including the forum\'s directory, network, and collaborative work modules.',
    schemaType: 'CollectionPage',
  }),
});

export const ROUTE_LIST = Object.freeze(Object.values(ROUTES));
export const ROUTES_BY_PATH = Object.freeze(
  Object.fromEntries(ROUTE_LIST.map((route) => [route.path, route])),
);

export const NOT_FOUND_META = Object.freeze({
  id: 'not-found',
  path: null,
  label: 'Not found',
  mainLabel: 'Page not found',
  title: 'Page Not Found | KCF KIIT',
  description: 'The requested KCF KIIT page could not be found.',
  robots: 'noindex, follow',
});

export function absoluteUrl(path = '/') {
  return new URL(path, `${SITE.url}/`).href;
}
