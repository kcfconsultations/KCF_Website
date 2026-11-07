import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { ROUTE_LIST, ROUTES, SITE } from '../apps/web/src/features/public-website/config/site.js';
import { createStructuredData, renderStaticSeo } from '../apps/web/src/features/public-website/lib/seo.js';

const readProjectFile = (path) => readFile(new URL(`../apps/web/${path}`, import.meta.url), 'utf8');

test('homepage exposes canonical SEO metadata and a valid linked-data graph', async () => {
  const html = await readProjectFile('index.html');

  assert.match(html, /<title>KCF KIIT \| Katalyst Consulting Forum<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/kcfkiit\.in\/" \/>/);
  assert.match(
    html,
    /KCF KIIT, the Katalyst Consulting Forum at KIIT, brings students together for consulting, strategy, problem solving, case competitions, and industry exposure\./,
  );

  const jsonLdMatch = html.match(/<script id="route-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLdMatch, 'Route JSON-LD must be present');
  const structuredData = JSON.parse(jsonLdMatch[1]);
  const organization = structuredData['@graph'].find((entry) => entry['@type'] === 'Organization');
  const website = structuredData['@graph'].find((entry) => entry['@type'] === 'WebSite');
  const webPage = structuredData['@graph'].find((entry) => entry['@type'] === 'WebPage');

  assert.equal(organization['@type'], 'Organization');
  assert.equal(organization.name, 'Katalyst Consulting Forum');
  assert.equal(organization.alternateName, 'KCF KIIT');
  assert.equal(organization.url, 'https://kcfkiit.in');
  assert.equal(organization.parentOrganization.name, 'KIIT University');
  assert.equal(website['@type'], 'WebSite');
  assert.equal(website.name, 'KCF KIIT');
  assert.equal(website.publisher['@id'], organization['@id']);
  assert.equal(webPage.url, 'https://kcfkiit.in/');
  assert.deepEqual(organization.sameAs, SITE.socialLinks.map((link) => link.url));
});

test('every public route emits distinct static metadata and structured data', () => {
  for (const route of ROUTE_LIST) {
    const metadata = renderStaticSeo(route);
    const structuredData = createStructuredData(route);
    const page = structuredData['@graph'].find((entry) => entry['@id']?.endsWith('#webpage'));

    assert.match(metadata, new RegExp(`<title>${route.title.replaceAll('&', '&amp;')}<\\/title>`));
    assert.match(metadata, new RegExp(`rel="canonical" href="https://kcfkiit\\.in${route.path === '/' ? '/' : route.path}"`));
    assert.equal(page.name, route.title);
    assert.equal(page.description, route.description);
  }

  assert.notEqual(ROUTES.home.description, ROUTES.cases.description);
  assert.notEqual(ROUTES.cases.description, ROUTES.members.description);
});

test('crawler files list every canonical public route', async () => {
  const [robots, sitemap] = await Promise.all([
    readProjectFile('public/robots.txt'),
    readProjectFile('public/sitemap.xml'),
  ]);

  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Allow: \//);
  assert.match(robots, /Sitemap: https:\/\/kcfkiit\.in\/sitemap\.xml/);
  for (const route of ROUTE_LIST.filter((route) => route.path !== '/members')) {
    const expectedUrl = route.path === '/' ? 'https://kcfkiit.in/' : `https://kcfkiit.in${route.path}`;
    assert.ok(sitemap.includes(`<loc>${expectedUrl}</loc>`));
  }
  assert.ok(!sitemap.includes('<loc>https://kcfkiit.in/members</loc>'));
});

test('social preview and static 404 assets have crawler-safe contracts', async () => {
  const [socialCard, notFound] = await Promise.all([
    readFile(new URL('../apps/web/public/kcf-social-card.png', import.meta.url)),
    readProjectFile('public/404.html'),
  ]);

  assert.equal(socialCard.toString('ascii', 1, 4), 'PNG');
  assert.equal(socialCard.readUInt32BE(16), 1200);
  assert.equal(socialCard.readUInt32BE(20), 630);
  assert.match(notFound, /<meta name="robots" content="noindex, follow" \/>/);
  assert.match(notFound, /<title>Page Not Found \| KCF KIIT<\/title>/);
});
