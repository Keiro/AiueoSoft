import { describe, expect, test } from 'vitest';
import type { Point } from '../src/core/geometry.ts';
import { judgeFree } from '../src/core/freeJudge.ts';
import type { Level } from '../src/core/levels.ts';
import { getKana } from '../src/data/kana.ts';
import { allChars } from '../src/data/rows.ts';
import { seeded, wobble } from './helpers.ts';

const chars = [...allChars('hira'), ...allChars('kata')];
const models = (c: string) => getKana(c).strokes.map((s) => s.points);
const each = <T>(f: (strokes: Point[][], i: number, id: string) => T) =>
  chars.flatMap((c) => models(c).map((_, i, all) => f(all, i, `${c}${i + 1}`)));

describe.each(['easy', 'normal', 'strict'] as const)('%s', (level: Level) => {
  test('お手本どおりなら全画が合格', () => {
    expect(each((m, i, id) => (judgeFree(m[i]!, m, i, level).ok ? '' : id)).filter(Boolean)).toEqual([]);
  });
  test('逆向きは全画が不合格', () => {
    expect(
      each((m, i, id) => (judgeFree([...m[i]!].reverse(), m, i, level).ok ? id : '')).filter(Boolean),
    ).toEqual([]);
  });
  test('先の画を書いたら不合格', () => {
    expect(
      each((m, i, id) =>
        m.slice(i + 1).map((s, k) => (judgeFree(s, m, i, level).ok ? `${id}→${i + k + 2}` : '')),
      )
        .flat()
        .filter(Boolean),
    ).toEqual([]);
  });
});

test('逆向きと順番ちがいは、理由がわかる', () => {
  const san = models('ミ');
  expect(judgeFree(san[1]!, san, 0, 'easy')).toEqual({ ok: false, reason: 'order' });
  const ichi = models('ニ');
  expect(judgeFree([...ichi[1]!].reverse(), ichi, 1, 'easy')).toEqual({ ok: false, reason: 'reverse' });
});

test('ゆれた線と、全体に少しずれた線の合格率', () => {
  const rate = (level: Level, size: number, shift: Point) => {
    const rng = seeded(3);
    const r = each((m, i) =>
      Array.from({ length: 10 }, () => {
        const drawn = wobble(m[i]!, size, rng).map(([x, y]): Point => [x + shift[0], y + shift[1]]);
        return judgeFree(drawn, m, i, level, i === 0 ? [0, 0] : shift).ok;
      }),
    ).flat();
    return r.filter(Boolean).length / r.length;
  };
  const table = {
    easy4: rate('easy', 4, [0, 0]),
    easy6shift: rate('easy', 6, [8, 6]),
    normal4: rate('normal', 4, [0, 0]),
    strict3: rate('strict', 3, [0, 0]),
  };
  expect(table.easy4).toBeGreaterThan(0.97);
  expect(table.easy6shift).toBeGreaterThan(0.93);
  expect(table.normal4).toBeGreaterThan(0.95);
  expect(table.strict3).toBeGreaterThan(0.93);
});
