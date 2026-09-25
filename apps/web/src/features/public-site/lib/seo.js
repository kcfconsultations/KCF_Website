import { SITE } from "../config/site.js";
import { socialLinks } from "./social-links.js";

export function createStructuredData(route, site = SITE) {
  const SITE = site;
  const absoluteUrl = (path) => new URL(path, SITE.url + "/").href;
  const pageUrl = absoluteUrl(route.path);
  const graph = [
    {
      "@type": "Organization",
      "@id": `${SITE.url}/#organization`,
      name: SITE.legalName,
      alternateName: SITE.name,
      url: SITE.url,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl(SITE.logoUrl),
        width: 1024,
        height: 682,
      },
      description: SITE.footerDescription,
      email: SITE.email,
      sameAs: socialLinks(SITE).map((link) => link.url),
      parentOrganization: {
        "@type": "EducationalOrganization",
        name: "KIIT University",
        url: "https://kiit.ac.in/",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      url: `${SITE.url}/`,
      name: SITE.name,
      alternateName: SITE.legalName,
      publisher: { "@id": `${SITE.url}/#organization` },
      inLanguage: SITE.language,
    },
    {
      "@type": route.schemaType,
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: route.title,
      description: route.description,
      isPartOf: { "@id": `${SITE.url}/#website` },
      about: { "@id": `${SITE.url}/#organization` },
      inLanguage: SITE.language,
    },
  ];

  if (route.path !== "/") {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: `${SITE.url}/`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: route.label,
          item: pageUrl,
        },
      ],
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

const escapeAttribute = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

// Build-time HTML metadata keeps social previews and crawlers independent of JS.
export function renderStaticSeo(route, site = SITE) {
  const SITE = site;
  const absoluteUrl = (path) => new URL(path, SITE.url + "/").href;
  const pageUrl = absoluteUrl(route.path);
  const structuredData = JSON.stringify(
    createStructuredData(route, SITE),
  ).replaceAll("<", "\\u003c");

  return `<!-- route-seo:start -->
    <title>${escapeAttribute(route.title)}</title>
    <meta name="description" content="${escapeAttribute(route.description)}" />
    <meta name="robots" content="${escapeAttribute(route.robots ?? "index, follow, max-image-preview:large")}" />
    <link rel="canonical" href="${escapeAttribute(pageUrl)}" />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${escapeAttribute(SITE.name)}" />
    <meta property="og:locale" content="${escapeAttribute(SITE.locale)}" />
    <meta property="og:title" content="${escapeAttribute(route.title)}" />
    <meta property="og:description" content="${escapeAttribute(route.description)}" />
    <meta property="og:url" content="${escapeAttribute(pageUrl)}" />
    <meta property="og:image" content="${escapeAttribute(absoluteUrl(route.socialImageUrl || SITE.socialImageUrl))}" />
    <meta property="og:image:width" content="${SITE.socialImageWidth}" />
    <meta property="og:image:height" content="${SITE.socialImageHeight}" />
    <meta property="og:image:alt" content="${escapeAttribute(SITE.legalName)}" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeAttribute(route.title)}" />
    <meta name="twitter:description" content="${escapeAttribute(route.description)}" />
    <meta name="twitter:image" content="${escapeAttribute(absoluteUrl(route.socialImageUrl || SITE.socialImageUrl))}" />
    <meta name="twitter:image:alt" content="${escapeAttribute(SITE.legalName)}" />

    <script id="route-structured-data" type="application/ld+json">${structuredData}</script>
    <!-- route-seo:end -->`;
}
