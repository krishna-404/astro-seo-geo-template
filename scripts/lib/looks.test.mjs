import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, usableLooks } from './looks.mjs';

const HEAD = 'No,Style Category,Type,Keywords,Best For,Do Not Use For,Performance,Accessibility,Status';
const line = (name, { type = 'General', cost = 'low', risk = 'low', status = 'active' } = {}) =>
  `1,${name},${type},"big type, ""quiet"" colour","Shops, clinics",Games,cost:${cost}|drivers:none,risk:${risk}|requires:x,${status}`;

test('commas and quotes inside a quoted field survive', () => {
  const [row] = parseCsv(`${HEAD}\r\n${line('Editorial Grid')}\r\n`);
  assert.equal(row.Keywords, 'big type, "quiet" colour');
  assert.equal(row['Best For'], 'Shops, clinics');
  assert.equal(row.Status, 'active');
});

test('only looks this template can hold are kept', () => {
  const csv = [
    HEAD,
    line('Editorial Grid'),
    line('Glassmorphism'),
    line('3D Product Preview', { cost: 'high' }),
    line('Neumorphism', { risk: 'high' }),
    line('Old one', { status: 'deprecated' }),
    line('Phone one', { type: 'Mobile' }),
  ].join('\n');
  assert.deepEqual(usableLooks(parseCsv(csv)).map((l) => l.name), ['Editorial Grid']);
});

test('a changed table gives no looks, never wrong ones', () => {
  assert.deepEqual(usableLooks(parseCsv('a,b\n1,2')), []);
});
