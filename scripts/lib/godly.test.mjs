import { test } from 'node:test';
import assert from 'node:assert/strict';
import { godlyCards } from './godly.mjs';

const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const item = { name: 'Weav Hero Section', url: 'https://godly.design/website/weav', image: 'https://cdn.godly.design/sites/weav/hero-desktop.webp' };

test('entries are read from the list block, past the others', () => {
  const html = ld({ '@type': 'WebSite' }) + ld({ mainEntity: { itemListElement: [item, { name: 'No picture' }] } });
  assert.deepEqual(godlyCards(html), [{ ...item, name: 'Weav' }]);
});

test('a changed page gives nothing', () => {
  assert.deepEqual(godlyCards('<script type="application/ld+json">{broken</script><p>Weav</p>'), []);
});
