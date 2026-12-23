#!/usr/bin/env node
/**
 * Realistic pictures for the site, through fal.ai, with the owner in charge.
 *
 *   npm run design:images                                    where things stand
 *   npm run design:images -- --theme harbour                 what a proof would ask and cost
 *   npm run design:images -- --theme harbour --yes           make it
 *   npm run design:images -- --slot home-hero --scene "…"    the final, in the chosen theme
 *   npm run design:images -- --approve <proof.jpg> --alt "…" the owner said yes
 *
 * WHY it works in steps. A picture costs money and a site's look is the
 * owner's call, so nothing is spent without --yes (the prompt and the price
 * print first) and nothing reaches the site without --approve. Proofs land in
 * marketing/design/image-proofs/ (gitignored); --approve moves one into
 * src/assets/generated/ and writes its row in src/data/imagery.json, which
 * check-source-rules holds to the files on disk. The order of work is
 * .claude/skills/design-direction/SKILL.md § 2b.
 *
 * Key: FAL_KEY in the environment (SETUP Phase 1, ACTIONS A-K08). It is sent
 * to fal.run hosts only. fal keeps results on a public URL for a while, so the
 * file is downloaded at once and the URL is not recorded.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { ASPECTS, MODELS, buildPrompt, imageUrl, isFalApi } from './lib/imagery.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LEDGER = join(root, 'src/data/imagery.json');
const PROOFS = join(root, 'marketing/design/image-proofs');
const SHIPPED = join(root, 'src/assets/generated');
const TIMEOUT_MS = 5 * 60_000;

const stop = (msg) => {
  console.error(`   ${msg}`);
  process.exit(1);
};

let args;
try {
  args = parseArgs({
    options: {
      theme: { type: 'string' },
      slot: { type: 'string' },
      scene: { type: 'string' },
      aspect: { type: 'string', default: '21:9' },
      model: { type: 'string' },
      approve: { type: 'string' },
      alt: { type: 'string' },
      yes: { type: 'boolean', default: false },
    },
  }).values;
} catch (e) {
  stop(e.message);
}

const ledger = JSON.parse(readFileSync(LEDGER, 'utf8'));
const today = new Date().toISOString().slice(0, 10);

if (args.approve) approve();
else if (args.theme || args.slot) await generate();
else status();

function status() {
  console.log(`   FAL_KEY: ${process.env.FAL_KEY ? 'set' : 'not set (SETUP Phase 1)'}`);
  console.log(`   themes: ${ledger.themes.map((t) => t.id + (t.chosen ? ' (chosen)' : '')).join(', ') || 'none yet: /design-direction § 2b writes two or three'}`);
  console.log(`   approved: ${ledger.images.map((i) => `${i.slot} → ${i.file}`).join(', ') || 'none, so the drawn horizon shows'}`);
}

async function generate() {
  const theme = args.theme ? ledger.themes.find((t) => t.id === args.theme) : ledger.themes.find((t) => t.chosen);
  if (!theme)
    stop(args.theme ? `No theme "${args.theme}" in src/data/imagery.json.` : 'No theme is chosen yet. The owner picks one first (/design-direction § 2b).');
  const scene = args.scene ?? theme.scene;
  if (!scene) stop('Say what the picture shows: --scene "…", or a `scene` on the theme.');
  if (!ASPECTS.includes(args.aspect)) stop(`--aspect is one of ${ASPECTS.join(', ')}.`);
  const model = MODELS[args.model ?? (args.slot ? 'final' : 'draft')];
  if (!model) stop(`--model is one of ${Object.keys(MODELS).join(', ')}.`);
  const prompt = buildPrompt(theme, scene);

  console.log(`   model:  ${model.id}\n   aspect: ${args.aspect}\n   cost:   about $${model.usd.toFixed(2)} (check https://fal.ai/models/${model.id})\n   prompt: ${prompt}\n`);
  if (!args.yes) return console.log('   Nothing sent. Show the owner the prompt and the cost, then add --yes.');
  if (!process.env.FAL_KEY) stop('FAL_KEY is not set. SETUP Phase 1 says how to add it.');

  const url = await run(model, prompt);
  const picture = await fetch(url).catch((e) => stop(`Could not download the picture from ${new URL(url).hostname} (${reason(e)}). Allow that host and run again.`));
  if (!picture.ok) stop(`The picture's download answered ${picture.status}.`);
  const type = picture.headers.get('content-type') ?? '';
  const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
  mkdirSync(PROOFS, { recursive: true });
  let n = 1;
  const name = () => `${args.slot ?? 'proof'}-${theme.id}-${n}`;
  while (existsSync(join(PROOFS, `${name()}.json`))) n += 1;
  writeFileSync(join(PROOFS, `${name()}.${ext}`), Buffer.from(await picture.arrayBuffer()));
  writeFileSync(
    join(PROOFS, `${name()}.json`),
    JSON.stringify({ slot: args.slot ?? 'home-hero', theme: theme.id, prompt, model: model.id, made: today }, null, 2) + '\n',
  );
  console.log(`   saved marketing/design/image-proofs/${name()}.${ext}\n   Show it to the owner. If they say yes: --approve ${name()}.${ext} --alt "what it shows"`);
}

/** Submit, wait, read. fal returns the URLs to poll; they are used as given. */
async function run(model, prompt) {
  const call = async (url, body) => {
    if (!isFalApi(url)) stop(`Refusing to send the key to ${url}.`);
    const res = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Key ${process.env.FAL_KEY}`, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      redirect: 'error',
    }).catch((e) => stop(`Could not reach ${new URL(url).hostname} (${reason(e)}). If this environment limits its network, allow queue.fal.run.`));
    const text = await res.text();
    if (res.status === 401 || res.status === 403) stop(`fal.ai refused the request (${res.status}): ${text.slice(0, 300)}`);
    if (!res.ok) stop(`fal.ai answered ${res.status}: ${text.slice(0, 300)}`);
    return JSON.parse(text);
  };
  const job = await call(`https://queue.fal.run/${model.id}`, model.body(prompt, args.aspect));
  const until = Date.now() + TIMEOUT_MS;
  for (;;) {
    const { status: s } = await call(job.status_url);
    if (s === 'COMPLETED') break;
    if (Date.now() > until) stop(`Still ${s} after five minutes. Request ${job.request_id} may finish later; it is in the fal.ai dashboard.`);
    await new Promise((r) => setTimeout(r, 2000));
  }
  try {
    return imageUrl(await call(job.response_url));
  } catch (e) {
    return stop(`fal.ai finished without a picture: ${e.message}`);
  }
}

function approve() {
  const file = basename(args.approve);
  const from = join(PROOFS, file);
  const meta = from.replace(/\.\w+$/, '.json');
  if (!existsSync(from) || !existsSync(meta)) stop(`No proof called ${file} in marketing/design/image-proofs/.`);
  if (!args.alt?.trim()) stop('Say what the picture shows: --alt "…".');
  const row = JSON.parse(readFileSync(meta, 'utf8'));
  if (args.slot) row.slot = args.slot;
  const old = ledger.images.find((i) => i.slot === row.slot);
  if (old) stop(`${row.slot} already shows ${old.file}. Remove its row and its file first.`);
  mkdirSync(SHIPPED, { recursive: true });
  copyFileSync(from, join(SHIPPED, file));
  ledger.images.push({ file, ...row, alt: args.alt.trim(), approved: today });
  writeFileSync(LEDGER, JSON.stringify(ledger, null, 2) + '\n');
  console.log(`   ${row.slot} → src/assets/generated/${file}, approved ${today}`);
}

function reason(e) {
  return e.cause?.code ?? e.cause?.message ?? e.message;
}
