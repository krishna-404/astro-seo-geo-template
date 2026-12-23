/** The scroll and animation rules (scripts/lib/motion.mjs). Shared file. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceProblems, foldedTimelines } from './motion.mjs';

test('a script that moves the page is a problem, on its own line', () => {
  assert.equal(sourceProblems('a\nel.scrollIntoView();')[0].line, 2);
  for (const code of ['window.scrollTo(0, 9)', 'scrollBox.scrollTop = 4', "addEventListener('wheel', f)", 'html { scroll-snap-type: y mandatory; }']) {
    assert.equal(sourceProblems(code).length, 1, code);
  }
});

test('reading the position, comments and sideways carousels are fine', () => {
  for (const code of ['if (el.scrollTop === 0) f()', '/* never scrollTo() */', '// el.scrollBy(1)', '.row { scroll-snap-type: x mandatory; }']) {
    assert.deepEqual(sourceProblems(code), [], code);
  }
});

test('a written exception lets a file through; an empty one does not', () => {
  assert.deepEqual(sourceProblems('// motion-exception: the owner approved the film\nscroll.scrollTo(0)'), []);
  assert.equal(sourceProblems('// motion-exception:\nscroll.scrollTo(0)').length, 1);
});

test('the shorthand beside a timeline is a problem, longhands are not', () => {
  assert.equal(sourceProblems('.a { animation: x linear both; animation-timeline: view(); }').length, 1);
  assert.deepEqual(sourceProblems('.a { animation-name: x; animation-timeline: view(); } .b { animation: y 1s; }'), []);
});

test('a timeline folded into the shorthand is found in built CSS', () => {
  assert.equal(foldedTimelines('.a{animation:linear both x view();color:red}').length, 1);
  assert.equal(foldedTimelines('.a{animation:linear both x --film}').length, 1);
  assert.deepEqual(foldedTimelines('.a{animation:x .3s var(--ease-out) both}.b{animation-timeline:view()}'), []);
});
