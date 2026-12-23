#!/usr/bin/env node
/**
 * Keep the shared files the same on every site built from the template.
 *
 *   npm run template:check               # which shared files differ, exit 1 if any
 *   npm run template:pull                # copy the template's versions in
 *   npm run template:pull -- --from ../astro-seo-geo-template   # from a folder
 *
 * WHY. Eight sites each carried their own copy of the scroll animations. The
 * same bug was fixed in one and stayed in seven, and the owner asked for the
 * same behaviour in each site's own words. A shared file has one home, the
 * template; a site takes it whole and never edits it.
 *
 * The list is scripts/template-shared.json, and it is shared too: the pull reads
 * the TEMPLATE's list, so a file added there reaches a site on its next pull.
 * Nothing is committed for you: read the diff, run `npm run verify`, commit.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize, isAbsolute } from 'node:path';

const LIST = 'scripts/template-shared.json';
const pull = process.argv.includes('--pull');
const at = process.argv.indexOf('--from');
const from = at > -1 ? process.argv[at + 1] : null;
if (at > -1 && !from) {
  console.error('template-sync: --from needs a folder');
  process.exit(2);
}
const source = JSON.parse(readFileSync(LIST, 'utf8')).source;

/** The template's copy of a file. Throws when it cannot be read. */
async function read(file) {
  if (from) return readFileSync(join(from, file), 'utf8');
  const res = await fetch(source + file, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${res.status} ${source + file}`);
  return res.text();
}

let theirs;
try {
  const { files } = JSON.parse(await read(LIST));
  const outside = files.find((f) => isAbsolute(f) || normalize(f).startsWith('..'));
  if (outside) throw new Error(`the list names a file outside the site: ${outside}`);
  // Everything is read before anything is written, so a failed download never
  // leaves half a set behind.
  theirs = await Promise.all(files.map(async (f) => [f, await read(f)]));
} catch (e) {
  console.error(`template-sync: could not read the template (${e.message})`);
  process.exit(2);
}

const differ = theirs.filter(([f, text]) => !existsSync(f) || readFileSync(f, 'utf8') !== text);
if (!differ.length) {
  console.log(`template-sync: all ${theirs.length} shared files match the template`);
  process.exit(0);
}
for (const [f, text] of differ) {
  console.log(`   ${pull ? 'updated' : existsSync(f) ? 'differs' : 'missing'}: ${f}`);
  if (!pull) continue;
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, text);
}
if (pull) {
  console.log('template-sync: read the diff, run `npm run verify`, then commit');
} else {
  console.error(`template-sync: ${differ.length} shared file(s) are not the template's. Run \`npm run template:pull\`, or make the change in the template first.`);
  process.exit(1);
}
