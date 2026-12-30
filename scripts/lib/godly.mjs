/**
 * Godly's galleries of one band at a time (godly.design/hero, /cta, /footer).
 * Each page carries its entries as a schema.org ItemList, which is what is
 * read: a name, the entry's page and a screenshot of that band alone.
 */
export const GODLY_BANDS = ['hero', 'cta', 'footer'];
export const godlyUrl = (band) => `https://godly.design/${band}/`;

export function godlyCards(html) {
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const items = JSON.parse(json).mainEntity?.itemListElement;
      if (!Array.isArray(items)) continue;
      return items
        .filter((i) => i.name && i.url && i.image)
        .map((i) => ({ name: i.name.replace(/ (Hero|CTA|Footer)( Section)?$/i, ''), url: i.url, image: i.image }));
    } catch {
      // not the block we want
    }
  }
  return [];
}
