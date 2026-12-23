/**
 * Approved imagery, by slot.
 *
 * Same shape as founderPhoto.ts: `import.meta.glob` rather than a plain
 * import, so a site with no generated images builds. A file is served only
 * when its row in src/data/imagery.json carries an approval date — an image
 * the owner has not seen does not reach the page, whatever is on disk.
 */
import type { ImageMetadata } from 'astro';
import ledger from '../data/imagery.json';

interface Row {
  file: string;
  slot: string;
  alt: string;
  approved: string;
}

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/generated/*.{jpg,jpeg,png,webp}', {
  eager: true,
});

export function imageFor(slot: string): { src: ImageMetadata; alt: string } | null {
  const row = (ledger.images as Row[]).find((i) => i.slot === slot && i.approved);
  const file = row && files[`../assets/generated/${row.file}`];
  return row && file ? { src: file.default, alt: row.alt } : null;
}
