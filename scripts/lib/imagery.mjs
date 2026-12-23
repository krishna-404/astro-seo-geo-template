/**
 * imagery.mjs — the pure half of `npm run design:images`: which models it may
 * call, what a picture will cost, what the request body looks like, and
 * whether the ledger and the files on disk agree.
 *
 * No network and no key in here, so all of it is unit-tested.
 */

/**
 * The image models, cheapest first. Request shapes, aspect ratios and prices
 * were read from fal.ai's model pages on 2026-12-23. PRICES MOVE: they are
 * here so a person sees a rough figure before saying yes, and the model page
 * is the one that is right.
 */
export const MODELS = {
  draft: {
    id: 'fal-ai/bytedance/seedream/v4.5/text-to-image',
    usd: 0.04,
    use: 'theme proofs: cheap enough to show three directions',
    body: (prompt, aspect) => ({ prompt, image_size: SIZES[aspect], num_images: 1 }),
  },
  final: {
    id: 'fal-ai/nano-banana-pro',
    usd: 0.15,
    use: 'the picture that ships',
    body: (prompt, aspect) => ({
      prompt,
      aspect_ratio: aspect,
      resolution: '2K',
      output_format: 'jpeg',
      num_images: 1,
    }),
  },
};

const SIZES = {
  '21:9': { width: 3024, height: 1296 },
  '16:9': { width: 2560, height: 1440 },
  '3:2': { width: 2400, height: 1600 },
  '1:1': { width: 2048, height: 2048 },
  '4:5': { width: 1920, height: 2400 },
};
export const ASPECTS = Object.keys(SIZES);

/**
 * What every prompt carries, whatever the theme. A generated picture sets a
 * scene; it never stands in for evidence, so it may not look like any.
 */
export const RAILS =
  'Photographic and natural, with believable light and texture. ' +
  'No text, no lettering, no logos, no brand marks, no user interface, no screens showing an interface, ' +
  'no recognisable person, no face in focus.';

/** The theme's look, then the scene, then the rails. */
export function buildPrompt(theme, scene) {
  return [scene, theme?.prompt, RAILS]
    .filter(Boolean)
    .map((s) => s.trim().replace(/\.?$/, '.'))
    .join(' ');
}

/** fal.ai's own hosts: the only place the key is ever sent. */
export function isFalApi(url) {
  const u = parse(url);
  return !!u && u.protocol === 'https:' && (u.hostname === 'fal.run' || u.hostname.endsWith('.fal.run'));
}

function parse(url) {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

/**
 * A queue result is COMPLETED whether it worked or failed, so the payload
 * decides. Returns the first image's URL or throws with fal's own reason.
 */
export function imageUrl(result) {
  const url = result?.images?.[0]?.url;
  if (url && parse(url)?.protocol === 'https:') return url;
  const why = result?.error ?? result?.detail ?? 'no image in the response';
  throw new Error(typeof why === 'string' ? why : JSON.stringify(why));
}

/**
 * Ledger against disk. Everything in src/assets/generated/ has a row saying
 * what it is, how it was made and when the owner approved it; every row has
 * its file. Returns the problems as sentences.
 */
export function ledgerProblems(ledger, files) {
  const out = [];
  const rows = ledger.images ?? [];
  const themes = new Set((ledger.themes ?? []).map((t) => t.id));
  for (const f of files) if (!rows.some((r) => r.file === f)) out.push(`${f} has no row in imagery.json`);
  const slots = new Set();
  for (const r of rows) {
    const name = r.file || '(row with no file)';
    if (!files.includes(r.file)) out.push(`${name} is in imagery.json but not in src/assets/generated/`);
    if (!r.alt?.trim()) out.push(`${name} has no alt text`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.approved ?? '')) out.push(`${name} has no approval date: the owner has not seen it`);
    if (!r.prompt?.trim() || !r.model?.trim()) out.push(`${name} does not record its prompt and model`);
    if (r.theme && !themes.has(r.theme)) out.push(`${name} names theme "${r.theme}", which is not in imagery.json`);
    if (!r.slot) out.push(`${name} has no slot`);
    else if (slots.has(r.slot)) out.push(`slot "${r.slot}" has two pictures; only the first would render`);
    slots.add(r.slot);
  }
  if ((ledger.themes ?? []).filter((t) => t.chosen).length > 1) out.push('more than one theme is chosen');
  return out;
}
