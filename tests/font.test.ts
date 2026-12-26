import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { usedChars } from '../scripts/used-chars.ts';

test('画面の文字がすべてフォントに入っている(足りなければ npm run font)', () => {
  const have = new Set(readFileSync(new URL('../src/assets/fonts/chars.txt', import.meta.url), 'utf8'));
  expect([...usedChars()].filter((c) => !have.has(c))).toEqual([]);
});
