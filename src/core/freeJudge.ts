import { centroid, dist, isSmallCircle, pathLength, resampleTo, type Point } from './geometry.ts';
import { FREE, type Level } from './levels.ts';

export type FreeResult =
  | { ok: true; offset: Point }
  | { ok: false; reason: 'reverse' | 'order' | 'shape' };

const N = 32;

function meanDistance(a: readonly Point[], b: readonly Point[], shift: Point): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const p = a[i]!;
    const q = b[i]!;
    sum += Math.hypot(p[0] - q[0] - shift[0], p[1] - q[1] - shift[1]);
  }
  return sum / a.length;
}

/**
 * 「じぶんで」の判定。書いた線とお手本を同じ数の点にして比べる。
 * drift は、ここまでの画がお手本からどれだけずれているか(文字全体の寄りを許すため)。
 */
export function judgeFree(
  drawn: readonly Point[],
  strokes: readonly (readonly Point[])[],
  index: number,
  level: Level,
  drift: Point = [0, 0],
): FreeResult {
  const rule = FREE[level];
  const model = resampleTo(strokes[index]!, N);
  const mine = resampleTo(drawn, N);
  const cm = centroid(model);
  const cu = centroid(mine);
  const shift: Point = [cu[0] - cm[0], cu[1] - cm[1]];
  const shape = meanDistance(mine, model, shift);
  const offset = dist(shift, drift);
  const modelLength = pathLength(model);
  const lengthRatio = pathLength(mine) / modelLength;

  // まだ書いていない別の画のほうが、はっきり近い
  const placed = meanDistance(mine, model, drift);
  for (let j = index + 1; j < strokes.length; j++) {
    const other = meanDistance(mine, resampleTo(strokes[j]!, N), drift);
    if (other < 9 && other < 0.5 * placed) return { ok: false, reason: 'order' };
  }

  // 逆からたどったほうが、はっきり近い
  const circle = isSmallCircle(model, modelLength);
  const backward = meanDistance(mine, [...model].reverse(), shift);
  if (!circle && backward < 0.6 * shape && offset <= rule.offset) {
    return { ok: false, reason: 'reverse' };
  }

  const fits =
    (circle ? Math.min(shape, backward) : shape) <= rule.shape &&
    offset <= rule.offset &&
    lengthRatio > 0.45 &&
    lengthRatio < 2.2;
  return fits ? { ok: true, offset: shift } : { ok: false, reason: 'shape' };
}
