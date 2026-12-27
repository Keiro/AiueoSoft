import { expect, test } from 'vitest';
import { choicesFor } from '../src/core/quiz.ts';
import { KANJI_ROWS } from '../src/data/kanji.ts';
import { STICKERS, stickerArt } from '../src/ui/stickers.ts';
import { rowsOf, SCRIPTS } from '../src/data/rows.ts';
import { seeded } from './helpers.ts';

const all = KANJI_ROWS.flatMap((r) => r.items);

test('クイズは3択で、正解が1つだけ。同じ読みや同じ絵は一緒に出さない', () => {
  const rng = seeded(4);
  const places = [0, 0, 0];
  for (const { items } of KANJI_ROWS)
    for (const target of items)
      for (let k = 0; k < 30; k++) {
        const c = choicesFor(target, items, all, rng);
        expect(c).toHaveLength(3);
        expect(c.filter((x) => x === target)).toHaveLength(1);
        expect(new Set(c.map((x) => x.say)).size, c.map((x) => x.char).join('')).toBe(3);
        expect(new Set(c.map((x) => x.pic)).size).toBe(3);
        places[c.indexOf(target)]!++;
      }
  // 正解の場所がかたよらない
  for (const n of places) expect(n / (all.length * 30)).toBeGreaterThan(0.25);
});

test('どの行にも、いつものシールと特別なシールが1枚ずつある', () => {
  expect(typeof stickerArt).toBe('function');
  expect(STICKERS).toHaveLength(106);
  expect(new Set(STICKERS.map((s) => s.id)).size).toBe(106);
  expect(new Set(STICKERS.map((s) => s.label)).size).toBe(106);
  for (const script of SCRIPTS)
    for (const kind of ['friend', 'treasure']) expect(STICKERS.filter((s) => s.script === script && s.kind === kind)).toHaveLength(rowsOf(script).length);
});

test('「じぶんで」書ける文字が10増えるごとのごほうびシールが、100文字まで10枚ある', () => {
  const list = STICKERS.filter((s) => s.kind === 'milestone');
  expect(list.map((s) => s.id)).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => `free-${n}`));
});
