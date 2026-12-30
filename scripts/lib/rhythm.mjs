/**
 * The rhythm of a page, read from what the browser measured per band: how tall
 * it is, how many words, how big its largest type, how much of it is picture.
 *
 * WHY. Each band can be fine and the page still read as a template, because
 * every band is the same size, says the same amount and shows nothing. The
 * numbers come from taste-skill's study of pages that hold a visitor
 * (github.com/Leonxlnx/taste-skill, MIT, read 30 Dec 2026): scenes of
 * different weight, and one or two with almost nothing in them. They are a
 * guide, so this advises (`npm run design:shoot`) and never fails a build.
 */
const PICTURE = 0.2; // a band is led by a picture from here
const QUIET = 25; // words, at most, in a band that lets the next one land
const LONG = 4; // fewer bands than this is a short page, with no rhythm to judge

/** Bands: `{ name, screens, words, type, picture }`. Returns plain sentences. */
export function rhythmNotes(bands) {
  if (bands.length < LONG) return [];
  const notes = [];
  if (!bands.slice(1).some((b) => b.picture >= PICTURE)) {
    notes.push('nothing to look at after the first screen: give one band a picture, a figure or the product');
  }
  if (!bands.some((b) => b.words <= QUIET)) {
    notes.push(`no quiet band: none has ${QUIET} words or fewer, so nothing makes the peak read as big`);
  }
  for (let i = 0; i < bands.length; ) {
    let j = i + 1;
    while (j < bands.length && alike(bands[i], bands[j])) j += 1;
    if (j - i >= 3) {
      notes.push(`${bands.slice(i, j).map((b) => b.name).join(', ')} read as one: mostly words, headings the same size`);
    }
    i = j;
  }
  return notes;
}

const alike = (a, b) =>
  a.picture < PICTURE && b.picture < PICTURE && Math.abs(a.type - b.type) <= Math.max(a.type, b.type) * 0.1;

/** One line per band, for the terminal. */
export const rhythmTable = (bands) =>
  bands
    .map(
      (b) =>
        `     ${b.name.slice(0, 30).padEnd(30)} ${b.screens.toFixed(1)} screens  ${String(b.words).padStart(4)} words  type ${Math.round(b.type)}px  picture ${Math.round(b.picture * 100)}%`,
    )
    .join('\n');

/** Runs in the page, at the desktop size. */
export const MEASURE_BANDS = () => {
  const shown = (el) => el.checkVisibility?.({ checkOpacity: false, checkVisibilityCSS: true }) ?? true;
  const bands = [...document.querySelectorAll('main section, main .band')].filter(
    (el) => shown(el) && !el.parentElement.closest('main section, main .band') && el.getBoundingClientRect().height > 40,
  );
  return bands.map((el) => {
    const box = el.getBoundingClientRect();
    let type = 0;
    for (const t of el.querySelectorAll('*')) {
      if (t.closest('svg') || !shown(t)) continue;
      if ([...t.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) {
        type = Math.max(type, parseFloat(getComputedStyle(t).fontSize));
      }
    }
    let area = 0;
    // A product screen built in HTML counts too, when it is marked as one.
    const PICTURES = 'img, video, svg, canvas, figure, [role="img"], [aria-hidden="true"]';
    for (const p of el.querySelectorAll(PICTURES)) {
      if (p.parentElement.closest(PICTURES) || !shown(p)) continue;
      const r = p.getBoundingClientRect();
      const w = Math.min(r.right, box.right) - Math.max(r.left, box.left);
      const h = Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top);
      if (w >= 120 && h >= 120) area += w * h;
    }
    const heading = el.querySelector('h1, h2, h3')?.textContent.trim().replace(/\s+/g, ' ');
    return {
      name: heading || el.className || el.tagName.toLowerCase(),
      screens: box.height / innerHeight,
      words: (el.innerText.match(/[\p{L}\p{N}]+/gu) ?? []).length,
      type,
      picture: Math.min(1, area / (box.width * box.height)),
    };
  });
};
