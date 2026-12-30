/** marketing/prompts.md is copied by people who do not know the repo yet, so every command in it has to work. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('every skill a prompt names exists', () => {
  const text = readFileSync('marketing/prompts.md', 'utf8');
  const named = [...new Set([...text.matchAll(/(?<=[\s(])\/([a-z]+(?:-[a-z]+)*)\b/g)].map((m) => m[1]))];
  assert.ok(named.length >= 5, 'the prompts name no skills: has the format changed?');
  assert.deepEqual(named.filter((n) => !existsSync(`.claude/skills/${n}/SKILL.md`)), []);
});
