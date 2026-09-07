import { ROUTES, SITE, absoluteUrl } from '../config/site.js';

export function createStructuredData(route) {
  const pageUrl = absoluteUrl(route.path);
  const graph = [
    {
      '@type': 'Organization',
      '@id': `${SITE.url}/#organization`,
      name: SITE.legalName,
      alternateName: SITE.name,
      url: SITE.url,
      logo: {
        '@type': 'ImageObject',
        url: SITE.logoUrl,
        width: 1024,
        height: 682,
      },
      description: ROUTES.home.description,
      email: SITE.email,
      sameAs: [SITE.linkedinUrl, SITE.instagramUrl],
      parentOrganization: {
        '@type': 'EducationalOrganization',
        name: 'KIIT University',
        url: 'https://kiit.ac.in/',
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE.url}/#website`,
      url: `${SITE.url}/`,
      name: SITE.name,
      alternateName: SITE.legalName,
      publisher: { '@id': `${SITE.url}/#organization` },
      inLanguage: SITE.language,
    },
    {
      '@type': route.schemaType,
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: route.title,
      description: route.description,
      isPartOf: { '@id': `${SITE.url}/#website` },
      about: { '@id': `${SITE.url}/#organization` },
      inLanguage: SITE.language,
    },
  ];

  if (route.path !== '/') {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${SITE.url}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: route.label,
          item: pageUrl,
        },
      ],
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

const escapeAttribute = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

// Build-time HTML metadata keeps social previews and crawlers independent of JS.
export function renderStaticSeo(route) {
  const pageUrl = absoluteUrl(route.path);
  const structuredData = JSON.stringify(createStructuredData(route)).replaceAll('<', '\\u003c');

  return `<!-- route-seo:start -->
    <title>${escapeAttribute(route.title)}</title>
    <meta name="description" content="${escapeAttribute(route.description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${pageUrl}" />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${SITE.name}" />
    <meta property="og:locale" content="${SITE.locale}" />
    <meta property="og:title" content="${escapeAttribute(route.title)}" />
    <meta property="og:description" content="${escapeAttribute(route.description)}" />
    <meta property="og:url" content="${pageUrl}" />
    <meta property="og:image" content="${SITE.socialImageUrl}" />
    <meta property="og:image:width" content="${SITE.socialImageWidth}" />
    <meta property="og:image:height" content="${SITE.socialImageHeight}" />
    <meta property="og:image:alt" content="Katalyst Consulting Forum at KIIT University" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeAttribute(route.title)}" />
    <meta name="twitter:description" content="${escapeAttribute(route.description)}" />
    <meta name="twitter:image" content="${SITE.socialImageUrl}" />
    <meta name="twitter:image:alt" content="Katalyst Consulting Forum at KIIT University" />

    <script id="route-structured-data" type="application/ld+json">${structuredData}</script>
    <!-- route-seo:end -->`;
}
