import { test } from 'node:test';
import assert from 'node:assert/strict';
import { group, settle } from './design-scan.mjs';

const f = (o) => ({ antipattern: 'dark-glow', name: 'Glow', severity: 'warning', selector: 'div > span.sun', page: '/ @1440', ...o });

test('the same finding on two pages is one row', () => {
  const rows = group([f(), f({ page: '/about @1440' }), f({ page: '/about @1440' })]);
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].pages, ['/ @1440', '/about @1440']);
});

test('advisory findings come last', () => {
  const rows = group([f({ antipattern: 'straggler', severity: 'advisory' }), f()]);
  assert.deepEqual(rows.map((r) => r.rule), ['dark-glow', 'straggler']);
});

test('an accepted entry covers its own selector only', () => {
  const rows = group([f(), f({ selector: 'a.btn' })]);
  const { open, waived, stale } = settle(rows, [{ rule: 'dark-glow', selector: 'span.sun', why: 'the drawn sun' }]);
  assert.deepEqual(open.map((r) => r.selector), ['a.btn']);
  assert.equal(waived.length, 1);
  assert.equal(stale.length, 0);
});

test('an entry that matches nothing is stale, and one with no reason is refused', () => {
  assert.equal(settle(group([f()]), [{ rule: 'marquee', why: 'x' }]).stale.length, 1);
  assert.throws(() => settle(group([f()]), [{ rule: 'dark-glow', why: ' ' }]), /needs a rule and a why/);
});
