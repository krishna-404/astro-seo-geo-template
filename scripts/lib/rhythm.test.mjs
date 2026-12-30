import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rhythmNotes } from './rhythm.mjs';

const band = (name, over = {}) => ({ name, screens: 1, words: 90, type: 40, picture: 0, ...over });

test('a page of same-sized word bands gets all three notes', () => {
  const notes = rhythmNotes([band('Hero', { type: 72, picture: 0.5 }), band('A'), band('B'), band('C')]);
  assert.equal(notes.length, 3);
  assert.match(notes[2], /^A, B, C read as one/);
});

test('a picture band and a quiet band clear it', () => {
  const page = [band('Hero', { type: 72 }), band('A'), band('Work', { picture: 0.6 }), band('B'), band('Close', { words: 12, type: 60 })];
  assert.deepEqual(rhythmNotes(page), []);
});

test('a short page is not judged', () => {
  assert.deepEqual(rhythmNotes([band('A'), band('B'), band('C')]), []);
});
