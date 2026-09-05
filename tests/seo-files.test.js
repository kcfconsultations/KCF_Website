import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const readProjectFile = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('homepage exposes canonical SEO metadata and valid Organization JSON-LD', async () => {
  const html = await readProjectFile('index.html');

  assert.match(html, /<title>KCF KIIT \| Katalyst Consulting Forum<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/kcfkiit\.in\/" \/>/);
  assert.match(
    html,
    /KCF KIIT, the Katalyst Consulting Forum at KIIT, brings students together for consulting, strategy, problem solving, case competitions, and industry exposure\./,
  );

  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(jsonLd.length, 2, 'Organization and WebSite JSON-LD must be present');

  const [organization, website] = jsonLd.map((match) => JSON.parse(match[1]));
  assert.equal(organization['@type'], 'Organization');
  assert.equal(organization.name, 'Katalyst Consulting Forum');
  assert.equal(organization.alternateName, 'KCF KIIT');
  assert.equal(organization.url, 'https://kcfkiit.in');
  assert.equal(organization.parentOrganization.name, 'KIIT University');
  assert.equal(website['@type'], 'WebSite');
  assert.equal(website.name, 'KCF KIIT');
  assert.equal(website.publisher['@id'], organization['@id']);
});

test('crawler files point to the canonical homepage', async () => {
  const [robots, sitemap] = await Promise.all([
    readProjectFile('public/robots.txt'),
    readProjectFile('public/sitemap.xml'),
  ]);

  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Allow: \//);
  assert.match(robots, /Sitemap: https:\/\/kcfkiit\.in\/sitemap\.xml/);
  assert.match(sitemap, /<loc>https:\/\/kcfkiit\.in\/<\/loc>/);
});
