#!/usr/bin/env node
/**
 * Post-deploy smoke against the LIVE site — the automated subset of
 * PLAYBOOK §8. Everything here checks behavior that only exists in front of
 * the origin (zone settings, redirect rules, edge headers), which no in-repo
 * check can see and which historically broke silently (the ancestor's www
 * redirect served 404 for days).
 *
 *   node scripts/smoke-live.mjs            # uses origin.mjs
 *   node scripts/smoke-live.mjs https://x  # explicit origin (staging checks)
 *
 * Soft-skips while origin.mjs still says example.com — a fresh template has
 * no live site to test, and a red post-deploy job on day one teaches people
 * to ignore red.
 *
 * Every request retries: a deploy propagates through Cloudflare's edge in
 * seconds but not atomically, and a flaky first request must not cry wolf.
 *
 * Deliberately NOT here: the real form submission (it emails humans and
 * writes the Sheet — PLAYBOOK §8 keeps it manual), and anything
 * Lighthouse-shaped (field data is the metric — §5).
 */

import { readFileSync } from 'node:fs';
import { SITE_URL } from '../src/data/origin.mjs';
import { SMOKE_AGENTS } from './lib/crawlers.mjs';
import { twinCollections, routeOfCollection } from './lib/routes.mjs';

const origin = process.argv[2] ?? SITE_URL;
if (/example\.com/.test(origin)) {
  console.log(`smoke-live: origin is still ${origin} — no live site yet, skipping (green).`);
  process.exit(0);
}
const host = new URL(origin).host;

let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`   ${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : ` — ${detail}`}`);
  if (!ok) fail = 1;
};

/** GET with bounded retries; returns the Response or null. Never follows
 *  redirects — the redirect IS the thing under test. */
async function req(url, opts = {}, tries = 3) {
  for (let i = 0; i < tries; i += 1) {
    try {
      return await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15_000), ...opts });
    } catch {
      await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
    }
  }
  return null;
}

console.log(`smoke-live: ${origin}`);

// ── routing (PLAYBOOK §8 "Routing") ────────────────────────────────────────
let r = await req(`${origin}/`);
check('/ answers 200', r?.status === 200, `got ${r?.status}`);

r = await req(`https://www.${host}/`);
check('www → 301 to apex', r?.status === 301 && !new URL(r.headers.get('location'), origin).host.startsWith('www.'), `got ${r?.status} → ${r?.headers.get('location')}`);

r = await req(`http://${host}/`);
check('http → https', [301, 308].includes(r?.status) && (r.headers.get('location') ?? '').startsWith('https://'), `got ${r?.status} → ${r?.headers.get('location')}`);

r = await req(`${origin}/about/`);
check('trailing slash normalises (307 — CHECKLIST §2)', [301, 307, 308].includes(r?.status) && new URL(r.headers.get('location'), origin).pathname === '/about', `got ${r?.status} → ${r?.headers.get('location')}`);

r = await req(`${origin}/definitely-not-a-page-${Date.now()}`);
check('unknown route → real 404', r?.status === 404, `got ${r?.status}`);

// Permanent redirects, read from src/data/redirects.json — the one place they
// live, so the live check cannot drift from the map. An empty map asserts
// nothing. (This used to regex-parse worker/index.ts; when the map moved to
// JSON the regex stopped matching and the assertions silently stopped running,
// which is why it reads the data file the worker itself imports.)
const { redirects } = JSON.parse(readFileSync('src/data/redirects.json', 'utf8'));
for (const [from, row] of Object.entries(redirects)) {
  r = await req(`${origin}${from}`);
  check(`${from} → 301 ${row.to}`, r?.status === 301 && new URL(r.headers.get('location'), origin).pathname === row.to, `got ${r?.status} → ${r?.headers.get('location')}`);
}

// ── headers (PLAYBOOK §8 "Headers") ────────────────────────────────────────
r = await req(`${origin}/`);
check('CSP present with generated hashes', (r?.headers.get('content-security-policy') ?? '').includes('sha256-'), 'marker shipped instead of the generated policy?');
check('security set on pages', r?.headers.get('x-content-type-options') === 'nosniff' && !!r?.headers.get('permissions-policy'));

check('text is compressed', /^(br|gzip|zstd)$/.test(r?.headers.get('content-encoding') ?? ''), `content-encoding: ${r?.headers.get('content-encoding')}`);
check('pages are cached at the edge', !!r?.headers.get('cf-cache-status') && /max-age=[1-9]/.test(r?.headers.get('cache-control') ?? ''), `cf-cache-status: ${r?.headers.get('cf-cache-status')}, cache-control: ${r?.headers.get('cache-control')}`);

// The fonts and scripts Astro fingerprints never change under one name.
const asset = (await r?.text())?.match(/(?:href|src)="(\/(?:_astro|fonts)\/[^"]+)"/)?.[1];
if (asset) {
  r = await req(`${origin}${asset}`);
  const age = Number((r?.headers.get('cache-control') ?? '').match(/max-age=(\d+)/)?.[1] ?? 0);
  check(`${asset} is cached for at least a week`, age >= 604800, `cache-control: ${r?.headers.get('cache-control')}`);
}

// The best of three, so one slow hop does not fail a deploy. Google calls a
// first byte within 800 ms good.
const times = [];
for (let i = 0; i < 3; i += 1) {
  const t = performance.now();
  await req(`${origin}/`);
  times.push(performance.now() - t);
}
check('the server answers within 800 ms', Math.min(...times) <= 800, `best of three: ${Math.round(Math.min(...times))} ms`);

r = await req(`${origin}/hi/smoke`);
check('/hi rewrite live: 200 + noindex header', r?.status === 200 && /noindex/.test(r?.headers.get('x-robots-tag') ?? ''), `got ${r?.status}, x-robots-tag: ${r?.headers.get('x-robots-tag')}`);

// A twin route, discovered from the live sitemap so the test tracks content.
const sitemap = await (await req(`${origin}/sitemap-0.xml`))?.text() ?? '';
const TWIN_PREFIXES = twinCollections().map((c) => `${routeOfCollection(c)}/`);
const twinUrl = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((m) => m[1])
  .find((u) => TWIN_PREFIXES.some((p) => new URL(u).pathname.startsWith(p)));
if (twinUrl) {
  r = await req(twinUrl, { headers: { accept: 'text/markdown' } });
  check('markdown twin negotiates live', (r?.headers.get('content-type') ?? '').includes('text/markdown') && /accept/i.test(r?.headers.get('vary') ?? ''), `ct=${r?.headers.get('content-type')} vary=${r?.headers.get('vary')}`);
} else {
  console.log('   (no content URLs in sitemap yet — twin negotiation untested)');
}

// Every page we ask Google to index answers, and is not a redirect.
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const broken = [];
for (let i = 0; i < listed.length; i += 8) {
  const batch = await Promise.all(listed.slice(i, i + 8).map(async (u) => [u, await req(u)]));
  for (const [u, res] of batch) {
    if (res?.status !== 200) broken.push(`${new URL(u).pathname} ${res?.status ?? 'no answer'}`);
    else if (/noindex/.test(res.headers.get('x-robots-tag') ?? '')) broken.push(`${new URL(u).pathname} sends noindex`);
  }
}
check(`every page in the sitemap answers 200 (${listed.length})`, listed.length > 0 && broken.length === 0, broken.slice(0, 5).join(', ') || 'the sitemap is empty');

for (const path of ['/search', '/contact/thanks']) {
  r = await req(`${origin}${path}`);
  if (r?.status !== 200) continue;
  check(`${path} is noindex`, /<meta name="robots" content="[^"]*noindex/.test(await r.text()));
}

// ── machine surfaces (PLAYBOOK §8 "Assets & metadata") ─────────────────────
for (const path of ['/favicon.ico', '/robots.txt', '/llms.txt', '/rss.xml', '/sitemap-index.xml', '/.well-known/security.txt']) {
  const res = await req(`${origin}${path}`);
  check(`${path} → 200`, res?.status === 200, `got ${res?.status}`);
}

// ── answer-engine crawlers get through the edge ────────────────────────────
// robots.txt permission means nothing if the WAF or a bot-management rule
// silently 403s the crawler: that failure is invisible in analytics and fatal
// to being cited (the AEO report's stage 1). AI crawlers identify themselves
// honestly and do not retry cleverly, so each named UA must get the same 200 a
// browser gets, on the homepage and on the machine brief. Cloudflare "Bot Fight
// Mode" and "Block AI bots" are the two toggles that break this.
//
// The agent list comes from scripts/lib/crawlers.mjs (SMOKE_AGENTS) — the one
// registry — so an answering engine added there gets its live check on the same
// commit instead of when somebody remembers this file exists.
for (const [name, ua] of Object.entries(SMOKE_AGENTS)) {
  for (const path of ['/', '/llms.txt']) {
    const res = await req(`${origin}${path}`, { headers: { 'user-agent': ua } });
    const challenged = /cf-mitigated|cf-chl/i.test([...(res?.headers ?? [])].map(([k, v]) => `${k}:${v}`).join(' '));
    check(`${name} fetches ${path} → 200, no challenge`, res?.status === 200 && !challenged, `got ${res?.status}${challenged ? ' (Cloudflare challenge)' : ''}`);
  }
}

if (fail) {
  console.log('\nsmoke-live FAILED — the live site disagrees with the repo. PLAYBOOK §8 has the manual follow-ups.');
  process.exit(1);
}
console.log('\nsmoke-live: live site agrees with the repo.');
