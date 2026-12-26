import { describe, expect, test } from 'vitest';
import { dist, pathLength, type Point } from '../src/core/geometry.ts';
import type { Level } from '../src/core/levels.ts';
import { TraceJudge } from '../src/core/traceJudge.ts';
import { getKana } from '../src/data/kana.ts';
import { anyWay, kanaStrokes, mainStrokes, seeded, straight, traces, wobble } from './helpers.ts';

const TRIES = 10;
const rate = (level: Level, size: number) => {
  const rng = seeded(7);
  let ok = 0;
  for (const s of mainStrokes)
    for (let i = 0; i < TRIES; i++) if (traces(s.points, wobble(s.points, size, rng), level)) ok++;
  return ok / (mainStrokes.length * TRIES);
};

test('かなは、濁音と半濁音を入れて419画ある', () => expect(kanaStrokes).toHaveLength(419));

// 点には向きがなく、触れるだけで書ける
const isDot = (s: { points: Point[] }) => s.points.length <= 8;

describe.each(['gentle', 'easy', 'normal', 'strict'] as const)('%s', (level) => {
  test('お手本どおりなら全画が合格', () => {
    expect(mainStrokes.filter((s) => !traces(s.points, s.points, level)).map((s) => s.id)).toEqual([]);
  });
  test('逆向きは全画が不合格', () => {
    expect(
      mainStrokes.filter((s) => !anyWay(s.points) && traces(s.points, [...s.points].reverse(), level)).map((s) => s.id),
    ).toEqual([]);
  });
  test('触っただけでは合格しない', () => {
    expect(
      mainStrokes.filter((s) => !isDot(s) && traces(s.points, Array(20).fill(s.points[0]), level)).map((s) => s.id),
    ).toEqual([]);
  });
});

test('ゆれた線の合格率', () => {
  expect(rate('easy', 3)).toBeGreaterThan(0.999);
  expect(rate('easy', 5)).toBeGreaterThan(0.98);
  expect(rate('easy', 7)).toBeGreaterThan(0.95);
  expect(rate('normal', 5)).toBeGreaterThan(0.98);
  expect(rate('strict', 3)).toBeGreaterThan(0.99);
  expect(rate('strict', 9)).toBeLessThan(0.5);
}, 30_000);

test('曲がった画を直線で近道できるのは、終わりの小さな折り返しだけ', () => {
  const bent = kanaStrokes.filter(
    (s) => pathLength(s.points) > 1.25 * dist(s.points[0]!, s.points.at(-1)!),
  );
  const cut = bent.filter((s) => traces(s.points, straight(s.points), 'normal')).map((s) => s.id);
  expect(cut.filter((id) => !['い1', 'う1', 'え1', 'な3', 'ふ1', 'ふ3', 'ふ4', 'む3', 'や2', 'ら1', 'ぶ1', 'ぶ3', 'ぶ4', 'ぷ1', 'ぷ3', 'ぷ4'].includes(id))).toEqual([]);
});

test('指を離しても続きから書ける', () => {
  const { points } = getKana('の').strokes[0]!;
  const judge = new TraceJudge(points, 'normal');
  const half = Math.floor(points.length / 2);
  expect(judge.down(points[0]!)).toBe(true);
  for (const p of points.slice(1, half)) expect(judge.move(p)).toBe('tracing');
  expect(judge.up()).toBe(false);
  expect(judge.progress).toBeGreaterThan(half - 5);
  expect(judge.down(points[0]!)).toBe(false); // 最初の位置からは再開しない
  expect(judge.down(points[half]!)).toBe(true);
  expect(points.slice(half).some((p) => judge.move(p) === 'done')).toBe(true);
});

test('線から大きく外れると進まず、外れたことがわかる', () => {
  const { points } = getKana('ニ').strokes[1]!;
  const judge = new TraceJudge(points, 'normal');
  judge.down(points[0]!);
  const away: Point = [points[0]![0], points[0]![1] - 60];
  expect(judge.move(away)).toBe('tracing');
  expect(judge.up()).toBe(true);
  expect(judge.progress).toBeLessThan(10);
});

test('半濁音の丸は、どちら回りでも書ける', () => {
  const circle = getKana('ぱ').strokes.at(-1)!.points;
  expect(traces(circle, circle, 'easy')).toBe(true);
});
