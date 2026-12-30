import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brandFile, parseBrands } from './brands.mjs';

const README = `## Collection
### Fintech & Crypto
- [**Stripe**](https://getdesign.md/stripe/design-md) - Payments. Navy ink, thin type
- [**Linear**](https://getdesign.md/linear.app/design-md) - Issue tracker. Ultra-minimal
### How to Use
1. Copy a file
`;

test('brands are read by group, with the file each one links to', () => {
  const [g, ...rest] = parseBrands(README);
  assert.equal(rest.length, 0);
  assert.equal(g.group, 'Fintech & Crypto');
  assert.deepEqual(g.brands[0], { name: 'Stripe', slug: 'stripe', look: 'Payments. Navy ink, thin type' });
  assert.match(brandFile(g.brands[1].slug), /\/design-md\/linear\.app\/DESIGN\.md$/);
});

test('a changed page gives nothing, never something wrong', () => {
  assert.deepEqual(parseBrands('# Moved\n- [Stripe](x)'), []);
});
