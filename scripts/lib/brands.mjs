/**
 * Known brands' looks, written down: VoltAgent's awesome-design-md
 * (github.com/VoltAgent/awesome-design-md, MIT). `npm run design:refs` lists
 * them by trade; each has a DESIGN.md with colours, type, spacing and parts.
 */
const RAW = 'https://raw.githubusercontent.com/VoltAgent/awesome-design-md/main';
export const BRANDS_URL = `${RAW}/README.md`;
export const brandFile = (slug) => `${RAW}/design-md/${slug}/DESIGN.md`;

/** The README's collection as `[{ group, brands: [{ name, slug, look }] }]`. */
export function parseBrands(text) {
  const groups = [];
  for (const line of text.split('\n')) {
    const head = /^### (.+)/.exec(line);
    if (head) groups.push({ group: head[1].trim(), brands: [] });
    const row = /^- \[\*\*(.+?)\*\*\]\(\S*?getdesign\.md\/([\w.-]+)\/design-md\)\s*-\s*(.+)/.exec(line);
    if (row && groups.length) groups.at(-1).brands.push({ name: row[1], slug: row[2], look: row[3].trim() });
  }
  return groups.filter((g) => g.brands.length);
}
