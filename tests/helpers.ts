import { dist, isSmallCircle, type Point } from '../src/core/geometry.ts';
import { TraceJudge } from '../src/core/traceJudge.ts';
import type { Level } from '../src/core/levels.ts';
import { getKana } from '../src/data/kana.ts';
import { SCRIPTS, allChars } from '../src/data/rows.ts';

/** 毎回同じ結果になる乱数 */
export function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** 波形のゆれを加えた、指の軌跡 */
export function wobble(points: readonly Point[], size: number, rng: () => number): Point[] {
  const p = rng() * 6;
  const q = rng() * 6;
  const r = 0.08 + rng() * 0.12;
  return points
    .map((pt, k): Point => [pt[0] + size * Math.sin(k * r + p), pt[1] + size * Math.cos(k * r * 0.8 + q)])
    .filter((_, k) => k % 3 === 0 || k === points.length - 1);
}

export function straight(points: readonly Point[]): Point[] {
  const a = points[0]!;
  const b = points[points.length - 1]!;
  const n = Math.max(2, Math.round(dist(a, b)));
  return Array.from({ length: n + 1 }, (_, k): Point => [
    a[0] + ((b[0] - a[0]) * k) / n,
    a[1] + ((b[1] - a[1]) * k) / n,
  ]);
}

export function traces(model: readonly Point[], finger: readonly Point[], level: Level): boolean {
  const judge = new TraceJudge(model, level);
  if (!judge.down(finger[0]!)) return false;
  if (judge.isDot) return true; // 点は触れるだけでよい
  return finger.slice(1).some((p) => judge.move(p) === 'done');
}

export const everyChar = SCRIPTS.flatMap(allChars);
const strokesFor = (chars: string[]) =>
  chars.flatMap((char) => getKana(char).strokes.map((s, i) => ({ id: `${char}${i + 1}`, points: s.points })));
/** 書く向きを問わない画。i の点と、半濁音の丸 */
export const anyWay = (points: readonly Point[]) => points.length <= 8 || isSmallCircle(points, points.length - 1);
/** 全コースの画 */
export const mainStrokes = strokesFor(everyChar);
export const kanaStrokes = strokesFor([...allChars('hira'), ...allChars('kata')]);
