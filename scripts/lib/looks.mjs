/**
 * The named looks `npm run design:refs` prints: UI UX Pro Max's style table
 * (github.com/nextlevelbuilder/ui-ux-pro-max-skill, MIT), read on the day and
 * cut to the ones a site from this template can hold.
 */
import { parseCsv } from './genai.mjs';

/** The table as one object per row, keyed by its header. */
export function parseLooks(text) {
  const [head = [], ...body] = parseCsv(text);
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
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
