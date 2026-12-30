#!/usr/bin/env node
/**
 * A second opinion on whether a page looks machine-made.
 *
 *   npm run build && npm run design:scan            the built site
 *   npm run design:scan -- --only /,/about          some of its pages
 *   npm run design:scan -- --live https://site.com  one or more live pages
 *   npm run design:scan -- --minor                  the minor ones in full too
 *
 * WHY. `check:design` gates the tells this repo has decided on; it cannot
 * see one nobody here has thought of. Impeccable (github.com/pbakaus/impeccable,
 * Apache-2.0) keeps a list of 60-odd, updated most weeks, and checks them on
 * the rendered page with no model and no key. On 30 Dec 2026 it found things
 * on the live sites that our sweep had passed.
 *
 * It ADVISES, it never gates. Its taste is not the owner's (it calls every
 * cream page and every Inter page a tell), and a deploy must not hang on a
 * download from someone else's release. Each finding is fixed, or accepted in
 * marketing/design-scan.json with a reason. One that keeps coming back and is
 * always right gets written into check-design-smells.mjs, which does gate.
 *
 * SAFETY. The version is pinned and read before it is raised; install scripts
 * are off; its telemetry, update check and network calls are off; its skill
 * and its edit hook are not installed. Nothing from it is copied here.
 * It drives a local Chrome: CHROMIUM_PATH, or playwright's if installed.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { extname, join, relative, sep } from 'node:path';
import { walkHtml } from './lib/html.mjs';
import { group, settle } from './lib/design-scan.mjs';

const VERSION = '4.13.22';
const DIST = 'dist';
const ACCEPTED = 'marketing/design-scan.json';
const SIZES = ['375x667', '1440x900'];

const args = process.argv.slice(2);
const list = (flag) => {
  const i = args.indexOf(flag);
  return i > -1 ? (args[i + 1] ?? '').split(',').map((s) => s.trim()).filter(Boolean) : null;
};
const live = list('--live');
const only = list('--only');

const fail = (msg) => {
  console.error(`   design:scan could not run: ${msg}`);
  process.exit(1);
};

let server;
let targets = live;
if (!live) {
  if (!existsSync(DIST)) fail('no dist/ — run `npm run build` first');
  const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(req.url.split('?')[0]);
      const body = await readFile(join(DIST, path));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const route = (p) => p.replace(/\/index\.html$|\.html$/, '') || '/';
  targets = walkHtml(DIST)
    .map((p) => '/' + relative(DIST, p).split(sep).join('/'))
    .filter((p) => !only || only.includes(route(p)))
    .sort()
    .map((p) => base + p);
}
if (!targets.length) fail('no page matches');

let browser = process.env.CHROMIUM_PATH;
if (!browser) {
  try {
    browser = (await import('playwright')).chromium.executablePath();
  } catch {
    // The scanner looks for an installed Chrome or Edge itself.
  }
}

const env = {
  ...process.env,
  npm_config_ignore_scripts: 'true',
  DO_NOT_TRACK: '1',
  IMPECCABLE_OFFLINE: '1',
  IMPECCABLE_NO_UPDATE_CHECK: '1',
  ...(browser ? { IMPECCABLE_BROWSER: browser } : {}),
  // Chrome will not start as root with its sandbox on (a container, CI).
  ...(process.getuid?.() === 0 ? { PUPPETEER_DANGEROUS_NO_SANDBOX: 'true' } : {}),
};

const run = (cliArgs) =>
  new Promise((resolve, reject) => {
    const child = spawn('npx', ['--yes', `impeccable@${VERSION}`, 'detect', ...cliArgs], { env });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', reject);
    child.on('close', (code) => {
      // 0 clean, 2 findings, anything else a page it could not read.
      if (code === 0 || code === 2) resolve(out);
      else reject(new Error(err.trim().split('\n').slice(0, 3).join(' ') || `exit ${code}`));
    });
  });

const scan = async ({ size, urls }) => {
  const found = JSON.parse(await run(['--json', '--no-config', '--viewport', size, ...urls]));
  return found.map((f) => ({ ...f, page: `${live ? f.file : new URL(f.file).pathname} @${size.split('x')[0]}` }));
};

// A handful of pages per browser, a few browsers at a time: one browser takes
// the pages one after the other, and a site of twenty took over three minutes.
const jobs = SIZES.flatMap((size) => {
  const parts = [];
  for (let i = 0; i < targets.length; i += 4) parts.push({ size, urls: targets.slice(i, i + 4) });
  return parts;
});
const findings = [];
try {
  await run(['--list-rules', '--quiet']); // fetch it once, so the workers do not race to fill the cache
  await Promise.all(
    Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) findings.push(...(await scan(job)));
    }),
  );
} catch (e) {
  server?.close();
  fail(e.message);
}
server?.close();

const accepted = existsSync(ACCEPTED) ? JSON.parse(readFileSync(ACCEPTED, 'utf8')).accepted : [];
const { open, waived, stale } = settle(group(findings), accepted);

const main = open.filter((r) => !r.advisory);
const minor = open.filter((r) => r.advisory);
console.log(`   ${targets.length} page(s) at 375 and 1440: ${main.length} to look at, ${minor.length} minor, ${waived.length} accepted\n`);
for (const r of args.includes('--minor') ? open : main) {
  console.log(`   [${r.rule}] ${r.name}`);
  console.log(`         ${r.snippet}`);
  if (r.selector) console.log(`         ${r.selector}`);
  console.log(`         ${r.pages.length} place(s), e.g. ${r.pages[0]}\n`);
}
if (minor.length && !args.includes('--minor')) {
  const count = new Map();
  for (const r of minor) count.set(r.rule, (count.get(r.rule) ?? 0) + 1);
  console.log(`   minor: ${[...count].map(([rule, n]) => `${rule} ×${n}`).join(', ')} (--minor lists them)`);
}
if (stale.length && !live && !only)
  console.log(`   no longer needed in ${ACCEPTED}: ${stale.map((a) => a.rule).join(', ')}`);
if (main.length) console.log(`   Fix each one, or accept it in ${ACCEPTED} with the reason.`);
