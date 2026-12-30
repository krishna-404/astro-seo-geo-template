/**
 * The pure half of `npm run design:scan`: grouping what the outside scanner
 * found and setting aside what this site has already answered.
 */

/** Findings on many pages and widths become one row per rule and selector. */
export function group(findings) {
  const rows = new Map();
  for (const f of findings) {
    const key = `${f.antipattern}|${f.selector ?? ''}|${f.selector ? '' : (f.snippet ?? '')}`;
    if (!rows.has(key))
      rows.set(key, {
        rule: f.antipattern,
        name: f.name,
        advisory: f.severity === 'advisory',
        selector: f.selector ?? '',
        snippet: f.snippet ?? '',
        pages: new Set(),
      });
    rows.get(key).pages.add(f.page);
  }
  return [...rows.values()]
    .map((r) => ({ ...r, pages: [...r.pages].sort() }))
    .sort((a, b) => a.advisory - b.advisory || b.pages.length - a.pages.length || a.rule.localeCompare(b.rule));
}

/**
 * Split rows into open and accepted. An accepted entry names a rule, says
 * why, and may narrow itself with `selector` (part of the selector). One with
 * no reason is an error: a waiver nobody explained is a finding somebody hid.
 * An entry that matched nothing is returned as `stale`, because it would
 * swallow the next real finding of that rule.
 */
export function settle(rows, accepted = []) {
  const bad = accepted.filter((a) => !a.rule || !a.why?.trim());
  if (bad.length) throw new Error(`design-scan.json: every accepted entry needs a rule and a why — ${JSON.stringify(bad[0])}`);
  const used = new Set();
  const open = [];
  const waived = [];
  for (const row of rows) {
    const hit = accepted.find((a) => a.rule === row.rule && (!a.selector || row.selector.includes(a.selector)));
    if (hit) {
      used.add(hit);
      waived.push({ ...row, why: hit.why });
    } else open.push(row);
  }
  return { open, waived, stale: accepted.filter((a) => !used.has(a)) };
}
