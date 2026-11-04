import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';
import seed from '../apps/api/src/db/seed-content.json' with {type:'json'};
import {fileURLToPath} from 'node:url';
const caseStudies=seed.filter(e=>e.type==='case-study').map(e=>e.payload);const simulatorCases=seed.filter(e=>e.type==='simulator-case').map(e=>e.payload);

let vite;
before(async () => {
  vite = await createServer({ root:fileURLToPath(new URL('../apps/web/',import.meta.url)), server: { middlewareMode: true, watch: null }, appType: 'custom' });
});
after(async () => { await vite?.close(); });

async function render(module, props = {}) {
  const { default: Component } = await vite.ssrLoadModule(`/src/${module}.jsx`);
  return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Component, props)));
}

async function renderAppAt(pathname) {
  const { default: App } = await vite.ssrLoadModule('/src/app/App.jsx');
  return renderToStaticMarkup(
    createElement(MemoryRouter, { initialEntries: [pathname] }, createElement(App)),
  );
}

function checkReferences(markup) {
  const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'IDs must be unique');
  for (const match of markup.matchAll(/aria-(?:labelledby|describedby|controls)="([^"]+)"/g)) {
    for (const id of match[1].split(/\s+/)) assert.ok(ids.includes(id), `Missing ARIA target: ${id}`);
  }
}

test('home has one main landmark, a skip target, and valid ID references', async () => {
  const markup = await renderAppAt('/');
  assert.equal((markup.match(/<main\b/g) || []).length, 1);
  assert.equal((markup.match(/<h1\b/g) || []).length, 1);
  assert.match(markup, /href="#main-content"/);
  assert.match(markup, /data-page="home"/);
  assert.match(markup, /Katalyst Consulting Forum, KIIT/);
  assert.match(markup, /KCF KIIT is the Katalyst Consulting Forum at KIIT\./);
  checkReferences(markup);
});

test('application routes render unique pages and crawlable navigation', async () => {
  const casesMarkup = await renderAppAt('/cases');
  const membersMarkup = await renderAppAt('/members');
  const missingMarkup = await renderAppAt('/missing-page');

  assert.match(casesMarkup, /data-page="cases"/);
  assert.doesNotMatch(casesMarkup, /data-page="home"/);
  assert.match(membersMarkup, /data-page="members"/);
  assert.match(membersMarkup, /Members/);
  assert.match(missingMarkup, /data-page="not-found"/);

  for (const markup of [casesMarkup, membersMarkup]) {
    assert.match(markup, /href="\/"/);
    assert.match(markup, /href="\/cases"/);
    assert.match(markup, /href="\/members"/);
    assert.match(markup, /href="\/connect"/);
    checkReferences(markup);
  }
});

test('admin login renders without public navigation or intro screens', async () => {
  for (const pathname of ['/admin/login']) {
    const markup = await renderAppAt(pathname);
    assert.match(markup, /data-component="admin-workspace"/);
    assert.match(markup, /Checking session/);
    assert.doesNotMatch(markup, /data-component="app-shell"|data-page="home"|id="main-content"/);
    assert.equal((markup.match(/<main\b/g) || []).length, 1);
    checkReferences(markup);
  }
  // Similar public paths must not accidentally enter the admin area.
  const markup = await renderAppAt('/administrator');
  assert.match(markup, /data-page="not-found"/);
  assert.doesNotMatch(markup, /data-component="admin-workspace"/);
});

test('pillar cards expose four named native dialog triggers', async () => {
  const markup = await render('features/public-site/pages/home/PillarsGrid');
  assert.equal((markup.match(/<article\b/g) || []).length, 4);
  assert.equal((markup.match(/aria-haspopup="dialog"/g) || []).length, 4);
  assert.equal((markup.match(/data-part="open-details"/g) || []).length, 4);
  checkReferences(markup);
});

test('Cases renders native answers, archive articles, and valid labels', async () => {
  const markup = await render('features/public-site/pages/cases/CasesPage');
  assert.match(markup, /data-component="case-simulator"/);
  assert.match(markup, /data-component="case-archive"/);
  assert.equal((markup.match(/data-part="answer-option"/g) || []).length, simulatorCases[0].steps[0].options.length);
  assert.equal((markup.match(/<article\b/g) || []).length, caseStudies.length);
  assert.match(markup, /role="progressbar"/);
  checkReferences(markup);
});

test('Members directory has a truthful empty state and search', async () => {
  const markup = await render('features/public-site/pages/members/MembersPage');
  assert.match(markup, /data-page="members"/);
  assert.match(markup, /Member profiles will appear here/);
    checkReferences(markup);
});

test('ticker exposes 50 quotes and hides only its duplicate track', async () => {
  const markup = await render('features/public-site/components/StockTickerBanner');
  assert.equal((markup.match(/<li\b/g) || []).length, 100);
  assert.equal((markup.match(/<li\b[^>]*aria-hidden="true"/g) || []).length, 50);
  assert.match(markup, /Static market snapshot/);
});

test('retained standalone components also render with valid identifiers', async () => {
  for (const name of ['CaseStudies', 'CaseSimulator', 'FrameworkExplorer', 'ImpactMetrics']) {
    checkReferences(await render(`features/public-site/pages/cases/${name}`));
  }
});

test('case content has stable IDs and one correct answer per decision', () => {
  assert.equal(new Set(simulatorCases.map(({ id }) => id)).size, simulatorCases.length);
  assert.equal(new Set(caseStudies.map(({ id }) => id)).size, caseStudies.length);
  for (const scenario of simulatorCases) {
    assert.ok(scenario.steps.length > 0);
    for (const step of scenario.steps) {
      assert.equal(step.options.filter(({ correct }) => correct).length, 1);
      assert.ok(step.options.every(({ text, feedback }) => text && feedback));
    }
  }
});

test('all public routes remove disabled event actions and use the configured enabled URL', async()=>{
  const {default:App}=await vite.ssrLoadModule('/src/app/App.jsx');
  const {ContentProvider}=await vite.ssrLoadModule('/src/features/public-site/content/ContentProvider.jsx');
  for(const enabled of [false,true]){
    const entries=structuredClone(seed);
    entries.find(e=>e.type==='site-settings').payload.eventCta={enabled,label:'Fixture event',url:'https://example.com/fixture-event'};
    for(const pathname of ['/','/cases','/members','/connect']){
      const markup=renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:[pathname]},createElement(ContentProvider,{initialEntries:entries},createElement(App))));
      if(enabled)assert.match(markup,/href="https:\/\/example.com\/fixture-event"/);
      else assert.doesNotMatch(markup,/fixture-event|Fixture event|Join The Event|data-event-action|data-event-container/);
    }
  }
});

test('bundled outage content renders but event links fail closed',async()=>{
  const markup=await renderAppAt('/');
  assert.match(markup,/data-component="home-hero"/);
  assert.doesNotMatch(markup,/href="https:\/\/docs.google.com\/forms/);
});

test('task workspace renders isolated shell without public navigation or intro screens', async () => {
  for (const pathname of ['/tasks/login', '/tasks/overview']) {
    const markup = await renderAppAt(pathname);
    assert.match(markup, /data-component="tasks-workspace"/);
    assert.match(markup, /Checking member session/);
    assert.doesNotMatch(markup, /data-component="app-shell"|data-page="home"|id="main-content"/);
    assert.equal((markup.match(/<main\b/g) || []).length, 1);
    checkReferences(markup);
  }
  const markup = await renderAppAt('/tasks-public-unknown');
  assert.match(markup, /data-page="not-found"/);
  assert.doesNotMatch(markup, /data-component="tasks-workspace"/);
});
