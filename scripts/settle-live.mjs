#!/usr/bin/env node
/**
 * Wait until the live edge serves this build, then purge what it cached before.
 *
 *   npm run settle        # right after `npm run deploy`
 *
 * WHY. A new version reaches Cloudflare's locations over a minute or two. A
 * visitor who gets the new HTML from one location and asks another for its
 * images gets a 404, and the edge caches that 404 under the file's own
 * Cache-Control — a week for fonts and images. `wrangler deploy` succeeding
 * says nothing about it, and neither does the smoke, which reads a few routes.
 *
 * HOW. Every built file is asked for with a query string nobody has used, so
 * the answer comes from the current version and never from the cache. After
 * two clean rounds in a row the cache is purged, and the plain URLs are
 * checked as a visitor would ask for them.
 *
 * Without purge credentials it still waits and checks, and says so.
 */
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { SITE_URL } from '../src/data/origin.mjs';

const ROUNDS = 12;
const PAUSE_MS = 5000;
const PARALLEL = 12;

// Pages, and the asset folders whose names change with the content. 404.html
// answers 404 by design; the underscore files are Cloudflare config, not URLs.
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => `${e.parentPath}/${e.name}`.slice('dist/'.length))
  .filter((f) => f !== '404.html' && (f.endsWith('.html') || /^(_astro|fonts|og)\//.test(f)))
  .map((f) => `/${f.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')}`);

if (!files.length) {
  console.error('settle: dist/ holds no pages — build first.');
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The files that do not answer 200, asked for `suffix`ed. */
async function missing(suffix) {
  const queue = [...files];
  const bad = [];
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    for (let f = queue.pop(); f !== undefined; f = queue.pop()) {
      try {
        const res = await fetch(SITE_URL + f + suffix, { signal: AbortSignal.timeout(15_000) });
        await res.arrayBuffer();
        if (res.status !== 200) bad.push(`${res.status} ${f}`);
      } catch (e) {
        bad.push(`${e.name} ${f}`);
      }
    }
  }));
  return bad;
}

const report = (bad) => bad.slice(0, 5).forEach((b) => console.error(`   ${b}`));

let clean = 0;
let bad = [];
for (let round = 1; round <= ROUNDS && clean < 2; round++) {
  if (round > 1) await sleep(PAUSE_MS);
  bad = await missing(`?settle=${Date.now()}`);
  clean = bad.length ? 0 : clean + 1;
  console.log(`settle: round ${round}, ${files.length - bad.length} of ${files.length} files served`);
}
if (clean < 2) {
  console.error('settle FAILED — the live site never served the whole build:');
  report(bad);
  process.exit(1);
}

const canPurge = process.env.CLOUDFLARE_ZONE_ID && process.env.CLOUDFLARE_API_TOKEN;
if (canPurge) {
  const purge = spawnSync('node', ['scripts/purge-cache.mjs'], { stdio: 'inherit' });
  if (purge.status !== 0) process.exit(purge.status ?? 1);
  await sleep(PAUSE_MS);
} else {
  console.warn('settle: no CLOUDFLARE_ZONE_ID or token, so nothing was purged.');
}

bad = await missing('');
if (bad.length) {
  console.error(`settle FAILED — ${bad.length} files are still wrong as visitors ask for them:`);
  report(bad);
  process.exit(1);
}
console.log(`settle: all ${files.length} files are live.`);
