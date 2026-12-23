#!/usr/bin/env node
/**
 * site-checklist.mjs — everything a finished site has, and the state of each.
 *
 *   npm run checklist                  # the list is sound, and where this site stands
 *   npm run checklist -- --update      # also rewrite marketing/site-checklist.md
 *   npm run checklist -- --due         # pages Claude still has to read, with the questions
 *   npm run checklist -- --gate        # exit 1 while a page to ship is unread or failed
 *   npm run checklist -- --record /blog/x pass "what was read and why it holds"
 *   npm run checklist -- --record /blog/x fail  tone "what is wrong"
 *   npm run checklist -- --record /blog/x gap   proof "what only the owner can supply"
 *
 * WHY. The tests already run in verify, the page audit and the live smoke.
 * What was missing was one list that says which test covers what, and the part
 * no script can answer: whether a page is any good. scripts/site-checklist.json
 * names, for every item, a test, a question for Claude, or a person's action.
 *
 * Nothing is tested twice here. An item whose test was renamed or deleted fails,
 * because a list that points at nothing reads as covered.
 *
 * READING A PAGE. Claude reads each built page once against every question that
 * fits it and records one verdict. The page's words are hashed, so a page comes
 * back only when its words change. `fail` blocks the gate. `gap` is something
 * the owner has to supply; it is reported and does not block. A site with
 * hundreds of generated pages names the directory and a sample size in
 * marketing/site-check.json → `sample`, e.g. { "/cities": 10 }.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPages, strip } from './lib/html.mjs';

const LIST = 'scripts/site-checklist.json';
const STATE = 'marketing/site-check.json';
const DOC = 'marketing/site-checklist.md';
/** After this many days an unchanged page is worth reading again. Never blocks. */
const REREAD_DAYS = 180;

const json = (p, otherwise) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : otherwise);

/** What is wrong with the list itself: rows nobody owns, tests that are gone. */
export function problems(list, { source, actionIds, na = {} }) {
  const bad = [];
  const seen = new Map();
  const ids = new Set();
  for (const item of list.items) {
    if (ids.has(item.id)) bad.push(`two items are called ${item.id}`);
    ids.add(item.id);
    const kinds = ['test', 'judge', 'action'].filter((k) => item[k]);
    if (kinds.length !== 1) bad.push(`${item.id} needs exactly one of test, judge, action`);
    for (const r of item.rows?.split(' ') ?? []) seen.set(r, item.id);
    if (na[item.id]) continue;
    for (const ref of item.test ?? []) {
      const [file, text] = ref.split(' § ');
      const code = source(file);
      if (code === null) bad.push(`${item.id}: scripts/${file} does not exist`);
      else if (!code.includes(text)) bad.push(`${item.id}: "${text}" is no longer in scripts/${file}`);
    }
    for (const id of item.action ?? []) if (!actionIds.has(id)) bad.push(`${item.id}: ${id} is not in marketing/ACTIONS.md`);
  }
  for (const { rows } of list.refused) {
    for (const r of rows.split(' ')) {
      if (seen.has(r)) bad.push(`row ${r} is both refused and in ${seen.get(r)}`);
      seen.set(r, 'refused');
    }
  }
  for (const [tab, n] of Object.entries(list.sheet)) {
    for (let i = 1; i <= n; i += 1) if (!seen.has(`${tab}${i}`)) bad.push(`row ${tab}${i} has no item`);
  }
  return bad;
}

/** Which questions a page is read against. Null: nothing to judge. */
export function kindOf(route, contentDirs) {
  if (route === '/') return 'home';
  if (/^\/about/.test(route) || /^\/author\//.test(route)) return 'about';
  if (route === '/pricing' || /^\/(solutions|services|products|vs)\/./.test(route)) return 'offer';
  if (contentDirs.some((d) => route.startsWith(`${d}/`))) return 'content';
  // Lists of links, contact and legal pages: the tests cover them.
  if (contentDirs.includes(route) || /^\/(sitemap|contact|privacy|terms|for-llms|404)/.test(route)) return null;
  return 'offer';
}

/** The page's own words. Navigation and related links change with every new post. */
export function wordsHash(html) {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? html;
  const own = main
    .replace(/<(nav|aside)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<section\b[^>]*class="[^"]*related[\s\S]*?<\/section>/g, ' ');
  return createHash('sha1').update(strip(own)).digest('hex').slice(0, 12);
}

/** The pages to judge, a sample where the site asked for one. */
export function pagesToJudge(pages, { contentDirs, sample = {} }) {
  const out = [];
  const sampled = new Map(Object.keys(sample).map((d) => [d, []]));
  for (const p of pages) {
    if (/<meta name="robots" content="[^"]*noindex/.test(p.html)) continue;
    const kind = kindOf(p.route, contentDirs);
    if (!kind) continue;
    const page = { route: p.route, kind, hash: wordsHash(p.html) };
    const dir = [...sampled.keys()].find((d) => p.route.startsWith(`${d}/`));
    if (dir) sampled.get(dir).push(page);
    else out.push(page);
  }
  for (const [dir, list] of sampled) {
    // The same pages every time, spread across the directory.
    const order = (p) => createHash('sha1').update(p.route).digest('hex');
    out.push(...list.sort((a, b) => order(a).localeCompare(order(b))).slice(0, sample[dir]));
  }
  return out;
}

export function verdictOf(page, judged, now = Date.now()) {
  const v = judged[page.route];
  if (!v) return { state: 'unread' };
  if (v.hash !== page.hash) return { state: 'changed' };
  const failed = Object.entries(v.notes ?? {}).filter(([, n]) => n.verdict === 'fail');
  if (failed.length) return { state: 'failed', failed };
  if ((now - new Date(v.date).getTime()) / 864e5 > REREAD_DAYS) return { state: 'old' };
  return { state: 'read' };
}

const questionsFor = (list, kind) =>
  list.items.filter((i) => i.judge && (i.judge.on === 'all' || i.judge.on.split(' ').includes(kind)));

function doc(list) {
  const how = (i) => {
    if (i.test) return `Test: ${i.test.map((t) => `\`${t.split(' § ')[0].replace(/^.*\//, '')}\``).filter((t, n, a) => a.indexOf(t) === n).join(', ')}`;
    if (i.judge) return `Claude reads: ${i.judge.rubric}`;
    return `You: ${i.action.join(', ')}`;
  };
  const lines = [
    '# What a finished site has',
    '',
    'Written by `npm run checklist -- --update` from `scripts/site-checklist.json`. Edit that file, not this one.',
    '',
    'A test runs in `npm run verify`, in the page audit or against the live site. Claude reads each page that is new or changed before it ships. The rest is yours, in `ACTIONS.md`.',
  ];
  for (const area of [...new Set(list.items.map((i) => i.area))]) {
    lines.push('', `## ${area}`, '', '| What | What checks it |', '|---|---|');
    for (const i of list.items.filter((x) => x.area === area)) lines.push(`| ${i.item} | ${how(i)} |`);
  }
  lines.push('', '## Left out', '', ...list.refused.map((r) => `- ${r.why}`));
  return `${lines.join('\n')}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const list = json(LIST);
  const state = { na: {}, sample: {}, judged: {}, ...json(STATE, {}) };
  const contentDirs = Object.values(json('src/data/collections.json', { collections: {} }).collections).map((c) => c.route);
  const pages = existsSync('dist') ? pagesToJudge(readPages('dist'), { contentDirs, sample: state.sample }) : [];

  if (args[0] === '--record') {
    const [, route, verdict, ...rest] = args;
    const page = pages.find((p) => p.route === route);
    const item = verdict === 'pass' ? null : rest.shift();
    const note = rest.join(' ').trim();
    const known = page && (!item || questionsFor(list, page.kind).some((q) => q.id === item));
    if (!page || !['pass', 'fail', 'gap'].includes(verdict) || !known || !note) {
      console.error(page
        ? 'checklist: --record <route> pass "<why>" | fail <question id> "<what is wrong>" | gap <question id> "<what is missing>"'
        : `checklist: ${route} is not a page to judge in dist/ (build first)`);
      process.exit(2);
    }
    const before = state.judged[route]?.hash === page.hash ? state.judged[route] : {};
    // A pass clears what failed before and keeps the gaps the owner still owes.
    const kept = Object.fromEntries(Object.entries(before.notes ?? {}).filter(([, n]) => verdict !== 'pass' || n.verdict === 'gap'));
    state.judged[route] = {
      hash: page.hash,
      date: new Date().toISOString().slice(0, 10),
      why: verdict === 'pass' ? note : (before.why ?? ''),
      ...(item || Object.keys(kept).length ? { notes: { ...kept, ...(item ? { [item]: { verdict, note } } : {}) } } : {}),
    };
    state.judged = Object.fromEntries(Object.entries(state.judged).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(STATE, `${JSON.stringify(state, null, 2)}\n`);
    console.log(`checklist: ${route} ${verdict}${item ? ` (${item})` : ''}`);
    process.exit(0);
  }

  const { parse, evaluate } = await import('./actions.mjs');
  const actions = new Map(parse(readFileSync('marketing/ACTIONS.md', 'utf8')).map((a) => [a.id, a]));
  const bad = problems(list, {
    source: (file) => (existsSync(join('scripts', file)) ? readFileSync(join('scripts', file), 'utf8') : null),
    actionIds: new Set(actions.keys()),
    na: state.na,
  });
  if (args.includes('--update')) writeFileSync(DOC, doc(list));
  else if (!existsSync(DOC) || readFileSync(DOC, 'utf8') !== doc(list)) bad.push(`${DOC} is out of date: npm run checklist -- --update`);

  const read = pages.map((p) => ({ ...p, ...verdictOf(p, state.judged) }));
  const inState = (...s) => read.filter((p) => s.includes(p.state));
  const blocking = inState('unread', 'changed', 'failed');

  if (args.includes('--due')) {
    for (const p of inState('unread', 'changed', 'failed', 'old')) {
      console.log(`\n${p.route} (${p.state})`);
      for (const [id, n] of p.failed ?? []) console.log(`  failed ${id}: ${n.note}`);
    }
    for (const kind of ['home', 'offer', 'content', 'about']) {
      if (!read.some((p) => p.kind === kind && p.state !== 'read')) continue;
      console.log(`\nQuestions for ${kind} pages:`);
      for (const q of questionsFor(list, kind)) console.log(`  ${q.id}: ${q.judge.rubric}`);
    }
  } else {
    const count = (k) => list.items.filter((i) => i[k]).length;
    const mine = [...new Set(list.items.flatMap((i) => i.action ?? []))].map((id) => actions.get(id)).filter(Boolean);
    const open = mine.filter((a) => a.mark !== '🚫' && !evaluate(a).done);
    const gaps = Object.entries(state.judged).flatMap(([route, v]) => Object.entries(v.notes ?? {}).filter(([, n]) => n.verdict === 'gap').map(([id, n]) => `${route} ${id}: ${n.note}`));
    console.log(`checklist: ${list.items.length} items: ${count('test')} by test, ${count('judge')} read by Claude, ${count('action')} by you`);
    console.log(`   pages read: ${inState('read', 'old').length} of ${read.length}${read.length ? '' : ' (no dist/, build first)'}`);
    console.log(`   your actions open: ${open.length} of ${mine.length}${open.length ? ` (${open.map((a) => a.id).join(', ')})` : ''}`);
    for (const g of gaps) console.log(`   gap: ${g}`);
    for (const [id, why] of Object.entries(state.na)) console.log(`   not here: ${id}: ${why}`);
  }

  for (const b of bad) console.log(`   FAIL: ${b}`);
  let blocked = false;
  if (args.includes('--gate')) {
    const template = /example\.com/.test(readFileSync('src/data/origin.mjs', 'utf8'));
    if (template) console.log('   gate: origin is still example.com, nothing ships from here');
    else if (!read.length) { console.log('   gate: no pages in dist/, build first'); blocked = true; }
    else if (blocking.length) {
      blocked = true;
      console.log(`   gate: ${blocking.length} page(s) to read before this ships: ${blocking.slice(0, 10).map((p) => `${p.route} (${p.state})`).join(', ')}`);
      console.log('   npm run checklist -- --due prints the questions');
    } else console.log('   gate: every page has been read');
  }
  process.exit(bad.length || blocked ? 1 : 0);
}
