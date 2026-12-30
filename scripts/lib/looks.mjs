/**
 * The named looks `npm run design:refs` prints: UI UX Pro Max's style table
 * (github.com/nextlevelbuilder/ui-ux-pro-max-skill, MIT), read on the day and
 * cut to the ones a site from this template can hold.
 */

/** RFC 4180: quoted fields, doubled quotes, commas and newlines inside them. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const [head = [], ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

// Looks the house rules refuse whatever the table says about them: frosted
// glass, colour-blob backgrounds, and the generated-page look by name.
const REFUSED = /glass|aurora|gradient mesh|ai-native|cursor|voice|zero interface/i;

/** General web looks that cost nothing to load and carry no high access risk. */
export function usableLooks(rows) {
  return rows
    .filter(
      (r) =>
        r.Type === 'General' &&
        r.Status === 'active' &&
        /^cost:low\b/.test(r.Performance) &&
        !/^risk:high\b/.test(r.Accessibility) &&
        !REFUSED.test(r['Style Category']),
    )
    .map((r) => ({ name: r['Style Category'], keywords: r.Keywords, bestFor: r['Best For'], notFor: r['Do Not Use For'] }));
}
