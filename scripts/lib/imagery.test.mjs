/** The rails around generated pictures: what is asked for, where the key may
 *  go, and what counts as an approved file. No network. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ASPECTS, MODELS, RAILS, buildPrompt, imageUrl, isFalApi, ledgerProblems } from './imagery.mjs';

test('every prompt carries the rails, last', () => {
  const p = buildPrompt({ prompt: 'Warm film look' }, 'A harbour at first light');
  assert.equal(p, `A harbour at first light. Warm film look. ${RAILS}`);
  assert.ok(buildPrompt(null, 'x').endsWith(RAILS));
});

test('each model builds a body for each aspect', () => {
  for (const a of ASPECTS) {
    assert.ok(MODELS.draft.body('p', a).image_size.width > 0);
    assert.equal(MODELS.final.body('p', a).aspect_ratio, a);
  }
});

test('the key goes to fal hosts over https and nowhere else', () => {
  assert.ok(isFalApi('https://queue.fal.run/fal-ai/x/requests/1/status'));
  for (const u of ['http://queue.fal.run/x', 'https://fal.run.evil.com/x', 'https://evilfal.run/x', 'nope', undefined])
    assert.equal(isFalApi(u), false, String(u));
});

test('a completed request that failed is an error, with the reason', () => {
  assert.equal(imageUrl({ images: [{ url: 'https://v3.fal.media/a.jpg' }] }), 'https://v3.fal.media/a.jpg');
  assert.throws(() => imageUrl({ detail: [{ msg: 'content policy' }] }), /content policy/);
  assert.throws(() => imageUrl({ images: [] }), /no image/);
});

test('the ledger and the folder have to agree', () => {
  const row = { file: 'a.jpg', slot: 'home-hero', theme: 't', alt: 'A harbour', prompt: 'p', model: 'm', approved: '2026-12-23' };
  const themes = [{ id: 't', chosen: true }];
  assert.deepEqual(ledgerProblems({ themes: [], images: [] }, []), []);
  assert.deepEqual(ledgerProblems({ themes, images: [row] }, ['a.jpg']), []);
  const says = (l, f, re) => assert.match(ledgerProblems(l, f).join('\n'), re);
  says({ images: [] }, ['a.jpg'], /no row/);
  says({ themes, images: [row] }, [], /not in src/);
  says({ themes, images: [{ ...row, alt: ' ' }] }, ['a.jpg'], /no alt/);
  says({ themes, images: [{ ...row, approved: '' }] }, ['a.jpg'], /no approval/);
  says({ themes, images: [{ ...row, prompt: '' }] }, ['a.jpg'], /prompt and model/);
  says({ themes: [], images: [row] }, ['a.jpg'], /not in imagery/);
  says({ themes, images: [row, { ...row, file: 'b.jpg' }] }, ['a.jpg', 'b.jpg'], /two pictures/);
});
