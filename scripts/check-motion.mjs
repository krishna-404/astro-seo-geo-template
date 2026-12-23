#!/usr/bin/env node
/**
 * Only the visitor moves the page, it waits for its animations, and the scroll-linked animations really run.
 *
 *   npm run check:motion -- --source   # src/ only, no build, no browser (pre-commit)
 *   npm run build && npm run check:motion
 *
 * WHY. Two defects shipped on every site built from the template and nobody saw
 * either. The CSS minifier broke every scroll-linked animation, which works in
 * `astro dev` and does nothing in the build; and one homepage film scrolled the
 * page by itself, so nobody could stop to read. So:
 *
 *  source     Nothing scrolls the page, answers the wheel or snaps it, and no
 *             `animation:` shorthand sits beside a timeline (scripts/lib/motion.mjs).
 *             A deliberate exception is written in the file as
 *             `motion-exception: <why, and who approved it>`. If it holds the
 *             page or plays on a clock, the element also carries
 *             `data-motion-exception="<why, and who approved it>"`, and that page
 *             is let off `free` and the clock half of `hero`. The captions
 *             inside that element may take turns; the words still have to be in
 *             the page, and the rest of the page is let off nothing in `crawl`.
 *  built      No timeline folded into a shorthand in dist/.
 *  still      A page left alone stays where it is.
 *  free       The wheel moves the page by what it asked for, up as well as down.
 *  hold       With HoldScroll.astro: a hard forward scroll stays on the hero, and
 *             on a film's beat, until the animation ends; then it lets go, within
 *             15 seconds. Back is free throughout, and reduced motion holds nothing.
 *  linked     Every element a scroll-linked rule matches has that animation, and
 *             it follows the page, not an `overflow: hidden` box around it.
 *  film       On a .film: each beat is the one showing in its stretch of the
 *             scroll, the film is at most 1.2 screens a beat, and no beat hides a
 *             link or a button (a keyboard would land on something invisible).
 *  hero       A .hero (or [data-hero]) is finished on arrival (every word at full strength, so the
 *             first paint is the real one), the scroll moves it from the start,
 *             and what plays on a clock is waited for (`data-hold`) and ends.
 *  crawl      Animation never costs a search engine or an AI crawler a word.
 *             Every word of the page without scripts or motion is there with
 *             motion too, and none is faded out in the very tall window a
 *             rendering crawler uses.
 *  plain      With reduced motion every beat is there to read, one under another.
 *
 * Shared file: change it in the template, not in a site.
 */
import { createServer } from 'node:http';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join, extname, relative, sep } from 'node:path';
import { sourceProblems, foldedTimelines } from './lib/motion.mjs';

const DIST = 'dist';
const failures = [];
const bad = (check, where, detail) => failures.push(`[${check}] ${where}: ${detail}`);

const walk = (dir, ext, out = []) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, ext, out);
    else if (ext.test(name)) out.push(p);
  }
  return out;
};
const finish = (ok) => {
  if (!failures.length) {
    console.log(`   ok: ${ok}`);
    process.exit(0);
  }
  console.error(`   FAIL: ${failures.length} motion problem(s)\n`);
  for (const f of failures) console.error(`   ${f}`);
  process.exit(1);
};

console.log('→ nothing moves the page but the visitor, and scroll animations are written so they survive the build');
const sources = walk('src', /\.(astro|css|m?[jt]sx?)$/);
for (const f of sources) {
  for (const p of sourceProblems(readFileSync(f, 'utf8'))) bad('source', `${f}:${p.line}`, p.message);
}
if (process.argv.includes('--source')) finish(`${sources.length} source files`);

const htmlFiles = walk(DIST, /\.html$/);
for (const f of [...htmlFiles, ...walk(DIST, /\.css$/)]) {
  for (const d of new Set(foldedTimelines(readFileSync(f, 'utf8')))) bad('built', f, `browsers reject \`${d}\``);
}

const { chromium } = await import('playwright');
const TYPES = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2',
};
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(req.url.split('?')[0]);
  try {
    const body = await readFile(join(DIST, path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, r)); // any free port: several sites are often checked at once
const PORT = server.address().port;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

const y = (page) => page.evaluate(() => Math.round(window.scrollY));
const jump = (page, top) =>
  page.evaluate(async (t) => {
    window.scrollTo({ top: t, behavior: 'instant' });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, top);
/** Turn the wheel and give the page up to two seconds to get where it was sent. */
const wheel = async (page, by) => {
  const want = (await y(page)) + by;
  await page.mouse.wheel(0, by);
  await page.waitForFunction((t) => Math.abs(window.scrollY - t) <= 5, want, { timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(80); // and it stays there
  return y(page);
};

/** Runs in the page: elements that a scroll-linked rule matches but does not animate. */
const UNLINKED = () => {
  const found = new Set();
  const running = document.getAnimations().filter((a) => a.timeline && !(a.timeline instanceof DocumentTimeline));
  const visit = (rules) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule && !matchMedia(rule.media.mediaText).matches) continue;
      if (rule instanceof CSSSupportsRule && !CSS.supports(rule.conditionText)) continue;
      const timeline = rule.style?.getPropertyValue('animation-timeline');
      if (timeline && !/^\s*(auto|none)?\s*$/.test(timeline)) {
        for (const selector of rule.selectorText.split(/,(?![^(]*\))/)) {
          const pseudo = /::(before|after)\s*$/.exec(selector)?.[0].trim() ?? null;
          for (const el of document.querySelectorAll(selector.replace(/::(before|after)\s*$/, '') || '*')) {
            const cs = getComputedStyle(el, pseudo);
            if (cs.display === 'none' || el.closest('[hidden]') || !el.getClientRects().length) continue;
            // A film with HoldScroll.astro plays its beats by the clock.
            if (cs.animationTimeline === 'auto' && el.closest('.film[data-live]')) continue;
            // A rule that names no animation for this element is a decision.
            if (cs.animationName === 'none' && cs.animationTimeline !== 'auto') continue;
            const mine = running.filter((a) => a.effect.target === el && (a.effect.pseudoElement ?? null) === pseudo);
            if (!mine.length) found.add(`${selector.trim()} (no animation)`);
            // `overflow: hidden` is a scroll container, so a view() inside one
            // follows a box that never scrolls. `overflow: clip` is not.
            for (const { timeline: { source } } of mine) {
              if (source && source !== document.scrollingElement && !/auto|scroll/.test(getComputedStyle(source).overflow)) {
                found.add(`${selector.trim()} (follows .${source.classList[0] ?? source.tagName}, which never scrolls: use overflow: clip there)`);
              }
            }
          }
        }
      }
      if (rule.cssRules?.length) visit(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) visit(sheet.cssRules);
  return [...found];
};

/** Runs in the page: which beats a visitor can read right now. */
const SHOWING = (film) =>
  [...film.querySelectorAll('.film__beat')]
    .map((beat, i) => [i, beat])
    .filter(([, beat]) => +getComputedStyle(beat).opacity > 0.9 && +getComputedStyle(beat.querySelector('.film__text') ?? beat).opacity > 0.9)
    .map(([i]) => i);

/**
 * Runs in the page: text a reader cannot see because something faded or hid it.
 * `within` limits it to one element, `onScreen` to what is in the window.
 */
const FADED = ({ within, onScreen }) => {
  const out = [];
  const root = document.querySelector(within);
  const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const text = texts.currentNode.nodeValue.trim();
    const el = texts.currentNode.parentElement;
    if (!text || !el.getClientRects().length || el.closest('[aria-hidden="true"], script, style')) continue;
    if (!onScreen && el.closest('[data-motion-exception]')?.dataset.motionException.trim().length > 10) continue;
    const box = el.getBoundingClientRect();
    if (onScreen && (box.bottom < 0 || box.top > innerHeight)) continue;
    let seen = 1;
    for (let e = el; e; e = e.parentElement) seen *= +getComputedStyle(e).opacity;
    if (seen < 0.5) out.push(text.slice(0, 40));
  }
  return out;
};
/** Runs in the page: its words, whatever their size, place or capitals. */
const WORDS = () => {
  for (const note of document.querySelectorAll('noscript')) note.remove(); // for a reader without scripts only
  return document.body.innerText.toLowerCase().split(/\s+/).filter(Boolean);
};
const some = (list) => list.slice(0, 3).map((t) => `"${t}"`).join(', ') + (list.length > 3 ? ` and ${list.length - 3} more` : '');

/**
 * Every page, a few at a time: a site of hundreds takes minutes one by one.
 * `check` gets a browser tab, the file and its route.
 */
const everyPage = async (options, check) => {
  const queue = htmlFiles.toSorted();
  const worker = async () => {
    const page = await browser.newPage(options);
    for (let file = queue.shift(); file; file = queue.shift()) await check(page, file, '/' + relative(DIST, file).split(sep).join('/'));
    await page.close();
  };
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, worker));
};

const HERO = 'main :is(.hero, [data-hero], [data-hold])';
let films = 0;
const wordsWithMotion = new Map();
for (const [width, height] of [[390, 844], [1440, 900]]) {
  await everyPage({ viewport: { width, height }, reducedMotion: 'no-preference' }, async (page, file, route) => {
    const where = `${route} @${width}`;
    await page.goto(`http://127.0.0.1:${PORT}${route}`, { waitUntil: 'load' });
    await page.mouse.move(width / 2, height / 2);
    await page.waitForTimeout(150);
    if (await y(page)) bad('still', where, 'the page scrolled with nobody touching it');

    for (const s of await page.evaluate(UNLINKED)) bad('linked', where, `\`${s}\` should move with the scroll and does not`);

    if (width === 390) wordsWithMotion.set(file, await page.evaluate(WORDS));
    const room = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    // An empty reason excuses nothing.
    const excused = await page.$eval('[data-motion-exception]', (e) => e.dataset.motionException.trim().length > 10).catch(() => false);
    const holds = (await page.$('script[data-hold-scroll]')) !== null;
    if (holds) {
      const held = () => page.evaluate(() => document.documentElement.hasAttribute('data-holding'));
      const letGo = () => page.waitForFunction(() => !document.documentElement.hasAttribute('data-holding'), null, { timeout: 15000 }).then(() => true, () => false);
      const push = async (what, end) => {
        for (let i = 0; i < 3 && (await held()); i += 1) await page.mouse.wheel(0, height * 2);
        await page.waitForTimeout(120);
        const at = await y(page);
        if ((await held()) && at > end + 2) bad('hold', where, `${what} let a hard scroll through to ${at}px (its end is ${end}px)`);
        if ((await held()) && at > 100) {
          await page.mouse.wheel(0, -100);
          await page.waitForTimeout(120);
          if ((await y(page)) > at - 50) bad('hold', where, `${what} does not let the visitor scroll back`);
        }
        if (!(await letGo())) bad('hold', where, `${what} never lets go`);
      };
      const end = await page.evaluate(() => {
        const box = document.querySelector('[data-hold]')?.getBoundingClientRect();
        return box ? Math.max(0, Math.floor(box.bottom + scrollY - innerHeight)) : 0;
      });
      await push('the hero', end);
      const beatEnd = await page.evaluate(() => {
        const film = document.querySelector('.film[data-live]');
        if (!film) return null;
        const top = Math.round(film.getBoundingClientRect().top + scrollY);
        window.scrollTo({ top, behavior: 'instant' });
        return top + Math.floor((film.offsetHeight - innerHeight) / film.querySelectorAll('.film__beat').length);
      });
      if (beatEnd !== null) {
        await page.waitForTimeout(80);
        if (!(await held())) bad('hold', where, 'the first beat of the film is not held');
        await push('the first beat', beatEnd);
      }
      await page.goto(`http://127.0.0.1:${PORT}${route}`, { waitUntil: 'load' });
      await letGo();
    }
    if (await page.$(HERO)) {
      const faded = await page.evaluate(FADED, { within: HERO, onScreen: true });
      if (faded.length) bad('hero', where, `not finished on arrival: ${some(faded)}`);
      const clocked = await page.evaluate((hero) =>
        document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline && a.effect.target?.closest(hero))
          .filter((a) => !a.effect.target.closest('[data-hold]') || a.effect.getComputedTiming().endTime === Infinity)
          .map((a) => a.animationName ?? 'a transition'),
        HERO,
      );
      if (clocked.length && !excused) bad('hero', where, `${some([...new Set(clocked)])} runs on a clock that nothing waits for: give the hero data-hold and let it end, or let the scroll drive it`);
      if (room > 200) {
        await jump(page, 60);
        const moving = await page.evaluate((hero) =>
          document.getAnimations().some((a) => {
            const p = a.effect.target?.closest(hero) && !(a.timeline instanceof DocumentTimeline) && a.effect.getComputedTiming().progress;
            return p > 0 && p < 1;
          }),
          HERO,
        );
        if (!moving && !excused) bad('hero', where, 'nothing in it answers the first 60px of scroll: use .leave-row and .leave-art (motion.css)');
        await jump(page, 0);
      }
    }

    if (room > 700 && !excused) {
      const down = await wheel(page, 600);
      const up = await wheel(page, -300);
      if (Math.abs(down - 600) > 5) bad('free', where, `the wheel asked for 600px and got ${down}`);
      if (Math.abs(up - (down - 300)) > 5) bad('free', where, `scrolling back up 300px moved ${down - up}px`);
    }

    for (const film of await page.$$('.film')) {
      const beats = await film.$$eval('.film__beat', (b) => b.length);
      if (!beats) continue;
      films += 1;
      const box = await film.evaluate((f) => ({ top: f.getBoundingClientRect().top + scrollY, height: f.offsetHeight }));
      const pinned = await film.$eval('.film__stage', (s) => getComputedStyle(s).position === 'sticky');
      if (!pinned) {
        bad('film', where, 'the stage does not stay put');
        continue;
      }
      if (beats < 2 || beats > 8) bad('film', where, `${beats} beats; motion.css lays out 2 to 8`);
      if (box.height > beats * height * 1.2) bad('film', where, `${(box.height / height).toFixed(1)} screens for ${beats} beats is a wait`);
      const travel = box.height - height;
      // Down, then up: the same beat has to show at the same place.
      const order = [...Array(beats).keys()];
      await page.keyboard.press('Shift'); // the jumps below are not a wheel's
      for (const i of [...order, ...order.toReversed()]) {
        await jump(page, box.top + (travel * (i + 0.6)) / beats);
        // A held film plays its beats by the clock: look at the finished beat.
        await film.evaluate((f) => f.getAnimations({ subtree: true }).forEach((a) => a.timeline === document.timeline && a.effect.getComputedTiming().endTime < Infinity && a.finish()));
        const showing = await film.evaluate(SHOWING);
        if (showing.at(-1) !== i) bad('film', where, `beat ${i + 1} of ${beats} is not the one showing in its stretch (showing: ${showing.map((n) => n + 1).join(', ') || 'none'})`);
      }
      const buttons = await film.$$eval('.film__beat :is(a[href], button, input, select, textarea, summary, [tabindex])', (e) => e.length);
      if (buttons) bad('film', where, `${buttons} link(s) or button(s) inside the beats: put them after the film`);
    }
  });
}

/** A page no crawler may index, such as an app's own screens, has none to lose. */
const crawled = (file) => !/<meta name="robots" content="[^"]*noindex/.test(readFileSync(file, 'utf8'));
await everyPage({ viewport: { width: 412, height: 12140 }, reducedMotion: 'no-preference' }, async (tall, file, route) => {
  if (!crawled(file)) return;
  await tall.goto(`http://127.0.0.1:${PORT}${route}`, { waitUntil: 'load' });
  const faded = await tall.evaluate(FADED, { within: 'body', onScreen: false });
  if (faded.length) bad('crawl', route, `faded out in a crawler's tall window: ${some(faded)}`);
});

const calm = { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' };
await everyPage(calm, async (page, file, route) => {
  if (!readFileSync(file, 'utf8').includes('data-hold-scroll')) return;
  await page.goto(`http://127.0.0.1:${PORT}${route}`, { waitUntil: 'load' });
  if (await page.evaluate(() => document.documentElement.hasAttribute('data-holding'))) bad('hold', route, 'the page is held with reduced motion on');
});
await everyPage({ ...calm, javaScriptEnabled: false }, async (plain, file, route) => {
  await plain.goto(`http://127.0.0.1:${PORT}${route}`, { waitUntil: 'load' });
  const withMotion = new Set(wordsWithMotion.get(file));
  const lost = (await plain.evaluate(WORDS)).filter((w) => !withMotion.has(w));
  if (lost.length && crawled(file)) bad('crawl', route, `words that animation or a script takes away: ${some([...new Set(lost)])}`);
  const hidden = await plain.$$eval('.film__beat', (beats) =>
    beats.filter((b, i) => {
      const above = beats[i - 1]?.getBoundingClientRect();
      const overlaps = above && b.parentElement === beats[i - 1].parentElement && b.getBoundingClientRect().top < above.bottom - 1;
      return overlaps || [b, ...b.querySelectorAll('*')].some((e) => getComputedStyle(e).opacity === '0');
    }).length,
  );
  if (hidden) bad('plain', route, `${hidden} beat(s) cannot be read with reduced motion on`);
});

await browser.close();
server.close();
failures.sort();
finish(`${htmlFiles.length} pages at 390 and 1440, ${films / 2} film(s)`);
