#!/usr/bin/env node
/**
 * sitemap-page.mjs — fill /sitemap with a link to every page search may list.
 *
 * Runs after `astro build` and reads the built pages, so a page made from a
 * data file, a CMS or a second language is on the list the day it ships and
 * nobody keeps the list by hand. src/pages/sitemap.astro supplies the page and
 * an empty `<div data-pages>`; `data-names` on it names a directory whose own
 * name does not read well, e.g. {"vs":"Comparisons"}; "" is the heading of the
 * top-level pages and "/" the link to the home page. `data-skip` is a list of
 * routes the site leaves unlinked on purpose.
 *
 * A site in more than one language has a sitemap page in each (/hi/sitemap),
 * and each lists the pages of its own language.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, ldNodes, readPages } from './lib/html.mjs';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const langOf = (html) => html.match(/<html\b[^>]*\slang="([^"]+)"/)?.[1];

/** The page title without the site's name after it. An h1 can be a slogan. */
function titleOf(html) {
  const title = decode(html.match(/<title>([^<]*)/)?.[1] ?? '').trim();
  const site = decode(html.match(/<meta property="og:site_name" content="([^"]*)"/)?.[1] ?? '');
  const short = site && title.endsWith(site) ? title.slice(0, -site.length).replace(/\s+[|—–-]\s+$/, '') : title;
  return short.endsWith(' ') ? title : short;
}

/** The name a page goes by in its own trail, which is shorter than its title. */
function crumbOf(html) {
  const list = ldNodes(html).find((n) => n['@type'] === 'BreadcrumbList')?.itemListElement;
  return list?.at(-1)?.name;
}

/**
 * The list for the sitemap page at `<prefix>/sitemap` as HTML: top-level pages
 * first, then one group per directory.
 */
export function sitemapHtml(pages, { names = {}, skip = [], prefix = '' } = {}) {
  const others = pages.map((p) => p.route.match(/^(\/.+)\/sitemap$/)?.[1]).filter((d) => d && d !== prefix);
  const groups = new Map([['', []]]);
  const inside = (route, dir) => route === dir || route.startsWith(`${dir}/`);
  const listed = pages.filter(
    (p) =>
      inside(p.route, prefix || '') &&
      !others.some((d) => inside(p.route, d)) &&
      !/\/(404|sitemap)$/.test(p.route) &&
      !skip.includes(p.route) &&
      !/<meta name="robots" content="[^"]*noindex/.test(p.html)
  );
  const home = prefix || '/';
  for (const p of listed) {
    const parts = p.route.slice(prefix.length).split('/').filter(Boolean);
    const dir = parts.length > 1 || (p.route !== home && listed.some((x) => x.route.startsWith(`${p.route}/`))) ? parts[0] : '';
    if (!groups.has(dir)) groups.set(dir, []);
    groups.get(dir).push({
      route: p.route,
      label: p.route === home ? (names['/'] ?? 'Home') : crumbOf(p.html) || titleOf(p.html) || p.route,
      lang: langOf(p.html),
    });
  }
  const main = langOf(pages.find((p) => p.route === home)?.html ?? '');
  const title = (dir) => names[dir] ?? (dir ? dir.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()) : 'Pages');
  return [...groups]
    .filter(([, list]) => list.length > 0)
    .map(([dir, list]) => {
      const links = list
        .sort((a, b) => (b.route === home) - (a.route === home) || a.route.split('/').length - b.route.split('/').length || a.label.localeCompare(b.label))
        .map((l) => `<li><a href="${esc(l.route)}"${l.lang && l.lang !== main ? ` lang="${esc(l.lang)}"` : ''}>${esc(l.label)}</a></li>`)
        .join('');
      return `<h2>${esc(title(dir))}</h2><ul>${links}</ul>`;
    })
    .join('');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const pages = readPages('dist');
  const sitemaps = pages.filter((p) => /(^|\/)sitemap$/.test(p.route));
  if (sitemaps.length === 0) {
    console.error('sitemap-page: the site has no /sitemap page');
    process.exit(1);
  }
  for (const page of sitemaps) {
    const slot = page.html.match(/<div\b[^>]*\sdata-pages\b[^>]*><\/div>/)?.[0];
    if (!slot) {
      console.error(`sitemap-page: no empty <div data-pages> on ${page.route}`);
      process.exit(1);
    }
    const read = (name, none) => JSON.parse(decode(slot.match(new RegExp(`data-${name}="([^"]*)"`))?.[1] ?? none));
    const list = sitemapHtml(pages, { names: read('names', '{}'), skip: read('skip', '[]'), prefix: page.route.replace(/\/sitemap$/, '') });
    // A function, so a "$" in a page title is not read as a pattern.
    writeFileSync(page.file, page.html.replace(slot, () => slot.replace('></div>', `>${list}</div>`)));
    console.log(`sitemap-page: ${page.route} lists ${list.split('<li>').length - 1} pages`);
  }
}
