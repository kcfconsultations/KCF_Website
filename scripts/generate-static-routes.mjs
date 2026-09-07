import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ROUTE_LIST } from '../src/config/site.js';
import { renderStaticSeo } from '../src/lib/seo.js';

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const distDirectory = join(projectRoot, 'dist');
const baseHtml = await readFile(join(distDirectory, 'index.html'), 'utf8');
const seoBlock = /<!-- route-seo:start -->[\s\S]*?<!-- route-seo:end -->/;

if (!seoBlock.test(baseHtml)) {
  throw new Error('The route SEO marker block is missing from dist/index.html');
}

for (const route of ROUTE_LIST) {
  // Cloudflare Pages serves cases.html as /cases and members.html as /members.
  const outputName = route.path === '/' ? 'index.html' : `${route.path.slice(1)}.html`;
  const routeHtml = baseHtml.replace(seoBlock, renderStaticSeo(route));
  await writeFile(join(distDirectory, outputName), routeHtml, 'utf8');
}
