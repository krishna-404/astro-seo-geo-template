/**
 * Every shared rule fails on a site that breaks it and passes on one that does
 * not (AGENTS rule 18: a check nobody has seen go red proves nothing).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { RULES, readSite, runRules, imageSize } from './site-rules.mjs';
import { fleschEase } from './readability.mjs';
import { sitemapHtml } from '../sitemap-page.mjs';
import { kindOf, pagesToJudge, problems, verdictOf, wordsHash } from '../site-checklist.mjs';

const ORIGIN = 'https://acme.test';

/** A PNG header is all imageSize reads. */
const png = (width, height) => {
  const b = Buffer.alloc(33);
  b.write('\x89PNG\r\n\x1a\n', 0, 'latin1');
  b.writeUInt32BE(width, 16);
  b.writeUInt32BE(height, 20);
  return b;
};

const FOOTER = '<footer><a href="/about">About</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/sitemap">Sitemap</a><a href="mailto:hi@acme.test">Mail</a><a href="/blog/one">One</a></footer>';
const ORG = { '@type': 'Organization', name: 'Acme', url: ORIGIN, email: 'hi@acme.test' };

function page(route, { main = `<p>Words about ${route}.</p>`, ld = [], head = '', footer = FOOTER } = {}) {
  const url = ORIGIN + (route === '/' ? '/' : route);
  const social = ['og:title', 'og:description', 'og:type', 'og:url', 'og:site_name'].map((p) => `<meta property="${p}" content="x">`).join('')
    + `<meta property="og:image" content="${ORIGIN}/card.png">`
    + ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'].map((n) => `<meta name="${n}" content="x">`).join('');
  return `<html><head><link rel="canonical" href="${url}">${social}${head}<script type="application/ld+json">${JSON.stringify({ '@graph': [ORG, ...ld] })}</script></head><body><main>${main}</main>${footer}</body></html>`;
}

const crumbs = { '@type': 'BreadcrumbList', itemListElement: [] };
const LIST = ['/', '/about', '/contact', '/privacy', '/terms', '/blog/one'];
const good = () => ({
  'index.html': page('/'),
  'about.html': page('/about'),
  'contact.html': page('/contact', { main: '<form></form><a href="mailto:hi@acme.test">Mail</a>' }),
  'privacy.html': page('/privacy'),
  'terms.html': page('/terms'),
  'sitemap.html': page('/sitemap', { main: LIST.map((r) => `<a href="${r}">x</a>`).join('') }),
  'blog/one.html': page('/blog/one', { main: '<time datetime="2026-01-01">1 January 2026</time><p>One.</p>', ld: [crumbs] }),
  'card.png': png(1200, 630),
});

/** What `id` says about the good site with `changes` made to it. */
function run(id, changes = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'site-rules-'));
  try {
    for (const [f, body] of Object.entries({ ...good(), ...changes })) {
      if (body === null) continue;
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), body);
    }
    const bad = [];
    RULES.find((r) => r.id === id).run(readSite({ dist: dir, brand: 'Acme', contentDirs: ['blog'] }), (m) => bad.push(m));
    return bad;
  } finally {
    rmSync(dir, { recursive: true });
  }
}

const long = Array.from({ length: 200 }, (_, i) => `word${i}`).join(' ');

/** One way to break each rule. */
const BREAKS = {
  'trust-pages': { 'terms.html': null },
  'legal-english': { 'hi/terms.html': page('/hi/terms').replace('<html>', '<html lang="hi-IN">') },
  'contact-ways': { 'contact.html': page('/contact', { main: '<form></form>' }) },
  'private-noindex': { 'search.html': page('/search') },
  'no-archives': { 'blog/tag/x.html': page('/blog/tag/x') },
  'no-placeholders': { 'about.html': page('/about', { main: '<p>Office address goes here.</p>' }) },
  'every-page-linked': { 'lost.html': page('/lost') },
  'near-duplicates': { 'about.html': page('/about', { main: `<p>${long}</p>` }), 'terms.html': page('/terms', { main: `<p>${long} end</p>` }) },
  breadcrumbs: { 'blog/one.html': page('/blog/one') },
  'offer-schema': { 'pricing.html': page('/pricing') },
  'video-schema': { 'about.html': page('/about', { main: '<iframe src="https://www.youtube.com/embed/x"></iframe>' }) },
  'no-self-rating': { 'about.html': page('/about', { ld: [{ '@type': 'LocalBusiness', aggregateRating: {} }] }) },
  'visible-date': { 'blog/one.html': page('/blog/one', { ld: [crumbs] }) },
  'sitemap-page': { 'pricing.html': page('/pricing') },
  'social-card': { 'card.png': png(600, 315) },
  'clean-urls': { 'About_Us.html': page('/About_Us') },
  'https-only': { 'about.html': page('/about', { main: '<img src="http://cdn.test/a.png" width="1" height="1">' }) },
  'image-weight': { 'about.html': page('/about', { main: '<img src="/big.png" width="1" height="1">' }), 'big.png': Buffer.alloc(400 * 1024) },
  'joined-words': { 'about.html': page('/about', { main: '<p>Read our<a href="/terms">terms</a>.</p>' }) },
  'brand-name': { 'about.html': page('/about', { main: '<p>AcMe makes things.</p>' }) },
  'entity-visible': { 'index.html': page('/').replace('"email":"hi@acme.test"', '"email":"other@acme.test"') },
};

test('every rule has a break in this file', () => {
  assert.deepEqual(RULES.map((r) => r.id).sort(), Object.keys(BREAKS).sort());
});

for (const rule of RULES) {
  test(`${rule.id}: passes a good site and fails a broken one`, () => {
    assert.deepEqual(run(rule.id), []);
    assert.notEqual(run(rule.id, BREAKS[rule.id]).length, 0);
  });
}

test('brand-name leaves domains, emails, capitals and longer words alone', () => {
  const main = '<p>ACME at acme.test, hi@acme.test, acmeology. Acme.</p>';
  assert.deepEqual(run('brand-name', { 'about.html': page('/about', { main }) }), []);
});

test('legal-english leaves English pages and other translated pages alone', () => {
  const at = (route, lang) => page(route).replace('<html>', `<html lang="${lang}">`);
  assert.deepEqual(run('legal-english', {
    'terms.html': at('/terms', 'en-IN'),
    'hi/pricing.html': at('/hi/pricing', 'hi'),
    'hi/glossary/shipping-bill.html': at('/hi/glossary/shipping-bill', 'hi'),
  }), []);
  assert.equal(run('legal-english', { 'gu/privacy-policy.html': at('/gu/privacy-policy', 'gu-IN') }).length, 1);
});

test('imageSize reads a PNG and refuses what it does not know', () => {
  assert.deepEqual(imageSize(png(1200, 630)), { width: 1200, height: 630 });
  assert.equal(imageSize(Buffer.from('<svg/>')), null);
});

test('reading ease puts plain words above long ones', () => {
  assert.ok(fleschEase('We fix the site. You see the change the same day.') > 80);
  assert.ok(fleschEase('Organizational transformation necessitates comprehensive interdepartmental communication.') < 20);
});

test('the sitemap page lists what search may list, and marks another language', () => {
  const at = (route, h1, extra = '', lang = 'en') => ({ route, html: `<html lang="${lang}"><title>${h1} | Acme</title><meta property="og:site_name" content="Acme">${extra}` });
  const html = sitemapHtml([
    at('/', 'Welcome'),
    at('/about', 'About &amp; us'),
    at('/thanks', 'Thanks', '<meta name="robots" content="noindex">'),
    at('/vs/a', 'Us or A'),
    at('/hi/about', 'हमारे बारे में', '', 'hi'),
  ], { names: { vs: 'Comparisons' } });
  assert.match(html, /<li><a href="\/">Home<\/a><\/li><li><a href="\/about">About &amp; us<\/a>/);
  assert.match(html, /<h2>Comparisons<\/h2>/);
  assert.match(html, /<a href="\/hi\/about" lang="hi">/);
  assert.doesNotMatch(html, /thanks/);
});

test('each language has its own sitemap page, and skipped routes stay out', () => {
  const at = (route, lang = 'en') => ({ route, html: `<html lang="${lang}"><h1>${route}</h1>` });
  const pages = [at('/'), at('/pricing'), at('/sitemap'), at('/about'), at('/hi', 'hi'), at('/hi/about', 'hi'), at('/hi/sitemap', 'hi')];
  const links = (opts) => [...sitemapHtml(pages, opts).matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links({ skip: ['/pricing'] }), ['/', '/about']);
  assert.deepEqual(links({ prefix: '/hi' }), ['/hi', '/hi/about']);
});

test('an exception silences only what it names, and goes stale loudly', () => {
  const said = [];
  const check = (_, fn) => fn((m) => said.push(m));
  const image = { route: '/', html: '<main><img src="/a.png"></main>' };
  const site = { pages: [image], indexable: [], byRoute: new Map(), dist: 'none', home: image, brand: 'Acme' };
  const only = Object.fromEntries(RULES.filter((r) => r.id !== 'image-weight').map((r) => [r.id, 'not in this test']));
  runRules(site, check, { na: only, except: { 'image-weight': { '/ /a.png': 'drawn by a script', '/gone': 'page removed' } } });
  assert.deepEqual(said, ['site-check.json excuses "/gone" from image-weight, and nothing needs it']);
});

/* ------------------------------------------------------------- the list */

const list = (over = {}) => ({ sheet: { S: 2 }, items: [{ id: 'a', area: 'x', rows: 'S1', item: 'a', test: ['t.mjs § hello'] }], refused: [{ rows: 'S2', why: 'no' }], ...over });
const ctx = { source: (f) => (f === 't.mjs' ? 'says hello' : null), actionIds: new Set(['A-L01']) };

test('the list fails on a lost row, a renamed test and an unknown action', () => {
  assert.deepEqual(problems(list(), ctx), []);
  assert.match(problems(list({ refused: [] }), ctx)[0], /S2 has no item/);
  assert.match(problems(list({ items: [{ id: 'a', rows: 'S1', item: 'a', test: ['t.mjs § bye'] }] }), ctx)[0], /no longer in/);
  assert.deepEqual(problems(list({ items: [{ id: 'a', rows: 'S1', item: 'a', test: ['t.mjs § bye'] }] }), { ...ctx, na: { a: 'why' } }), []);
  assert.match(problems(list({ items: [{ id: 'a', rows: 'S1', item: 'a', action: ['A-X9'] }] }), ctx)[0], /not in marketing/);
});

test('a page comes back when its words change, not when its related links do', () => {
  const html = (words, related) => `<main><p>${words}</p><section class="related"><a href="/x">${related}</a></section></main>`;
  assert.equal(wordsHash(html('same', 'one')), wordsHash(html('same', 'two')));
  const pg = { route: '/x', hash: wordsHash(html('new', '')) };
  const today = new Date().toISOString().slice(0, 10);
  assert.equal(verdictOf(pg, {}).state, 'unread');
  assert.equal(verdictOf(pg, { '/x': { hash: 'old', date: today } }).state, 'changed');
  assert.equal(verdictOf(pg, { '/x': { hash: pg.hash, date: today } }).state, 'read');
  assert.equal(verdictOf(pg, { '/x': { hash: pg.hash, date: today, notes: { tone: { verdict: 'fail' } } } }).state, 'failed');
  assert.equal(verdictOf(pg, { '/x': { hash: pg.hash, date: today, notes: { proof: { verdict: 'gap' } } } }).state, 'read');
  assert.equal(verdictOf(pg, { '/x': { hash: pg.hash, date: '2020-01-01' } }).state, 'old');
});

test('noindex pages and lists are not judged, and a sample stays the same', () => {
  const pages = Array.from({ length: 30 }, (_, i) => ({ route: `/cities/c${i}`, html: '<main>x</main>' }));
  const opts = { contentDirs: ['/blog'], sample: { '/cities': 5 } };
  const first = pagesToJudge(pages, opts).map((p) => p.route);
  assert.equal(first.length, 5);
  assert.deepEqual(pagesToJudge([...pages].reverse(), opts).map((p) => p.route), first);
  assert.equal(pagesToJudge([{ route: '/x', html: '<meta name="robots" content="noindex">' }], opts).length, 0);
  assert.equal(kindOf('/blog', ['/blog']), null);
  assert.equal(kindOf('/blog/a', ['/blog']), 'content');
});
