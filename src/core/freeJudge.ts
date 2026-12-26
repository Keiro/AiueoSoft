import { centroid, dist, isSmallCircle, pathLength, resampleTo, type Point } from './geometry.ts';
import { FREE, type Level } from './levels.ts';

export type FreeResult =
  | { ok: true; offset: Point }
  /** partial: 途中までは合っている。続きを書けばよい */
  | {
      ok: false;
      reason: 'reverse' | 'order' | 'shape' | 'partial';
      /** お手本からの遠さ。前の回と比べて「さっきより じょうず」と言えるかを決める */
      gap: number;
    };

const N = 40;
/** 対応のずれをどこまで許すか(点の数) */
const BAND = Math.round(N * 0.42);

interface Match {
  /** 対応する点どうしの平均距離 */
  cost: number;
  pairs: [number, number][];
}

/**
 * 2本の線を、伸び縮みを許しながら順番に対応させる(DTW)。
 * tail までは、どちらかの線の終わりが余っていてもよい。はらいの長短で落とさないため。
 */
function match(mine: readonly Point[], model: readonly Point[], tail: number): Match {
  const total = new Float64Array(N * N).fill(Infinity);
  const steps = new Uint16Array(N * N);
  const from = new Uint8Array(N * N);
  for (let i = 0; i < N; i++) {
    for (let j = Math.max(0, i - BAND); j <= Math.min(N - 1, i + BAND); j++) {
      const at = i * N + j;
      let best = i === 0 && j === 0 ? 0 : Infinity;
      let count = 0;
      let way = 0;
      if (i > 0 && j > 0 && total[at - N - 1]! < best) [best, count, way] = [total[at - N - 1]!, steps[at - N - 1]!, 1];
      if (i > 0 && total[at - N]! < best) [best, count, way] = [total[at - N]!, steps[at - N]!, 2];
      if (j > 0 && total[at - 1]! < best) [best, count, way] = [total[at - 1]!, steps[at - 1]!, 3];
      total[at] = best + dist(mine[i]!, model[j]!);
      steps[at] = count + 1;
      from[at] = way;
    }
  }
  const first = Math.floor((N - 1) * (1 - tail));
  let end = N * N - 1;
  let cost = total[end]! / steps[end]!;
  const consider = (at: number) => {
    const c = total[at]! / steps[at]!;
    if (c < cost) [cost, end] = [c, at];
  };
  for (let k = first; k < N; k++) {
    consider((N - 1) * N + k);
    consider(k * N + N - 1);
  }
  const pairs: [number, number][] = [];
  for (let at = end; ; ) {
    pairs.push([Math.floor(at / N), at % N]);
    const way = from[at]!;
    if (way === 0) break;
    at -= way === 1 ? N + 1 : way === 2 ? N : 1;
  }
  return { cost, pairs };
}

/** 位置と大きさを合わせてから比べる。大きさは 0.7〜1.45 倍までしか合わせない。 */
function fit(mine: readonly Point[], model: readonly Point[], tail: number): { cost: number; shift: Point } {
  const cm = centroid(model);
  const cu = centroid(mine);
  let shift: Point = [cu[0] - cm[0], cu[1] - cm[1]];
  let scale: Point = [1, 1];
  let best = { cost: Infinity, shift };
  for (let round = 0; round < 4; round++) {
    const moved = model.map((p): Point => [cm[0] + (p[0] - cm[0]) * scale[0] + shift[0], cm[1] + (p[1] - cm[1]) * scale[1] + shift[1]]);
    const { cost, pairs } = match(mine, moved, tail);
    if (cost < best.cost) best = { cost, shift };
    const a = centroid(pairs.map(([i]) => mine[i]!));
    const b = centroid(pairs.map(([, j]) => model[j]!));
    const grow = (n: 0 | 1) => {
      // まっすぐな線の細いほうの幅で大きさが暴れないよう、1倍に引き寄せる
      let up = pairs.length * 20;
      let down = up;
      for (const [i, j] of pairs) {
        up += (mine[i]![n] - a[n]) * (model[j]![n] - b[n]);
        down += (model[j]![n] - b[n]) ** 2;
      }
      return Math.min(1.45, Math.max(0.7, up / down));
    };
    scale = [grow(0), grow(1)];
    shift = [a[0] - cm[0] - (b[0] - cm[0]) * scale[0], a[1] - cm[1] - (b[1] - cm[1]) * scale[1]];
  }
  return best;
}

/** 始点と終点を結んだ線から、左右それぞれに最もふくらんだ所の、幅と位置(0〜1) */
function bulge(points: readonly Point[]): { width: number; at: number }[] {
  const a = points[0]!;
  const b = points[points.length - 1]!;
  const len = dist(a, b) || 1;
  const out = [{ width: 0, at: 0 }, { width: 0, at: 0 }];
  points.forEach((p, i) => {
    const side = ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / len;
    const o = out[side > 0 ? 0 : 1]!;
    if (Math.abs(side) > o.width) [o.width, o.at] = [Math.abs(side), i / (points.length - 1)];
  });
  return out;
}

/** なめらかに回った向きの合計(度)。輪を1周すると約360。折り返しの角は数えない。 */
function winding(points: readonly Point[]): number {
  const p = resampleTo(points, 26);
  let sum = 0;
  for (let i = 2; i < p.length; i++) {
    const [ax, ay] = [p[i - 1]![0] - p[i - 2]![0], p[i - 1]![1] - p[i - 2]![1]];
    const [bx, by] = [p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]];
    const turn = (Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180) / Math.PI;
    if (Math.abs(turn) < 100) sum += turn;
  }
  return sum;
}

/** 線が自分自身と交わって、輪を作っているか */
function hasLoop(points: readonly Point[]): boolean {
  const p = resampleTo(points, 50);
  const side = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 1; i < p.length; i++) {
    for (let j = i + 5; j < p.length; j++) {
      const [a, b, c, d] = [p[i - 1]!, p[i]!, p[j - 1]!, p[j]!];
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
    }
  }
  return false;
}

/** 曲がる画をまっすぐ書いたり、輪を省いたりしていないか */
function hasFeatures(drawn: readonly Point[], model: readonly Point[], length: number): boolean {
  if (hasLoop(model)) {
    const turn = winding(model);
    return Math.abs(turn) < 250 || (winding(drawn) * Math.sign(turn)) / Math.abs(turn) > 0.35;
  }
  const chord = dist(model[0]!, model[model.length - 1]!);
  if (chord < 0.3 * length) return true;
  const have = bulge(drawn);
  // 終わり近くの小さな折り返し(ア の1画目など)は、省いてもよい
  return bulge(model).every(
    ({ width, at }, side) => width < 0.35 * chord || width < 16 || at > 0.6 || have[side]!.width > 0.3 * width,
  );
}

const move = (points: readonly Point[], by: Point): Point[] => points.map((p) => [p[0] + by[0], p[1] + by[1]]);

/**
 * 「じぶんで」の判定。
 * drift は、ここまでの画がお手本からどれだけずれているか(文字全体の寄りを許すため)。
 */
export function judgeFree(
  drawn: readonly Point[],
  strokes: readonly (readonly Point[])[],
  index: number,
  level: Level,
  drift: Point = [0, 0],
): FreeResult {
  const target = strokes[index]!;
  const length = pathLength(target);
  if (!isSmallCircle(target, length)) return judgeAs(target, drawn, strokes, index, level, drift);
  // 半濁音の丸は、どこから書きはじめても、どちら回りでもよい。書いた線の始点に近い所から始まる丸と比べる
  const cu = centroid(drawn);
  const cm = centroid(target);
  const angle = (p: Point, c: Point) => Math.atan2(p[1] - c[1], p[0] - c[0]);
  const from = angle(drawn[0]!, cu);
  const n = target.length - 1;
  let start = 0;
  let near = Infinity;
  target.forEach((p, i) => {
    const d = Math.abs(Math.atan2(Math.sin(angle(p, cm) - from), Math.cos(angle(p, cm) - from)));
    if (d < near) [near, start] = [d, i];
  });
  const round = Array.from({ length: n + 1 }, (_, k) => target[(start + k) % n]!);
  const clockwise = judgeAs(round, drawn, strokes, index, level, drift);
  return clockwise.ok ? clockwise : judgeAs([...round].reverse(), drawn, strokes, index, level, drift);
}

function judgeAs(
  target: readonly Point[],
  drawn: readonly Point[],
  strokes: readonly (readonly Point[])[],
  index: number,
  level: Level,
  drift: Point,
): FreeResult {
  const rule = FREE[level];
  const modelLength = pathLength(target);
  const cm = centroid(target);

  // i の点のような、ごく短い画は、置いた場所だけを見る
  if (modelLength < 8) {
    const cu = centroid(drawn);
    const offset: Point = [cu[0] - cm[0], cu[1] - cm[1]];
    const ok = dist(offset, drift) <= rule.offset * 0.6 && pathLength(drawn) < 26;
    return ok ? { ok, offset } : { ok: false, reason: 'shape', gap: dist(offset, drift) };
  }

  const model = resampleTo(target, N);
  const mine = resampleTo(drawn, N);
  const forward = fit(mine, model, rule.tail);
  const lengthRatio = pathLength(drawn) / modelLength;
  // 小さい画ほど、わずかなずれでも別の形になる
  const limit = Math.min(rule.shape, Math.max(rule.shape * 0.45, modelLength * 0.13));
  const offset = dist(forward.shift, drift);
  const fail = (reason: 'reverse' | 'order' | 'shape' | 'partial'): FreeResult => ({ ok: false, reason, gap: forward.cost + offset * 0.3 });

  // まだ書いていない別の画のほうが、はっきり近い
  // 「青」の横線のように近くに並ぶ画は、見分けられないので順番ちがいとは言わない
  const here = match(mine, move(model, drift), 0).cost;
  if (here > 9) {
    for (const later of strokes.slice(index + 1)) {
      const other = resampleTo(later, N);
      if (match(model, other, 0).cost < 12) continue; // 濁点の2つの点など
      const there = match(mine, move(other, drift), 0).cost;
      if (there < 9 && there < 0.45 * here) return fail('order');
    }
  }

  // 逆からたどったほうが、はっきり近い(半濁音の丸は向きを問わない)
  if (!isSmallCircle(model, modelLength) && offset <= rule.offset * 1.3) {
    const a = model[0]!;
    const b = model[N - 1]!;
    const straight = dist(a, b) > 0.75 * modelLength;
    const u = drawn[0]!;
    const v = drawn[drawn.length - 1]!;
    const against = (v[0] - u[0]) * (b[0] - a[0]) + (v[1] - u[1]) * (b[1] - a[1]) < 0;
    const backward = fit(mine, [...model].reverse(), rule.tail).cost;
    if (straight ? against && backward <= limit * 1.5 : backward < 0.6 * forward.cost && backward <= limit * 1.3) {
      return fail('reverse');
    }
    if (straight && against) return fail('shape');
  }

  if (
    forward.cost <= limit &&
    offset <= rule.offset &&
    lengthRatio >= rule.length &&
    lengthRatio < 2.2 &&
    hasFeatures(drawn, target, modelLength)
  ) {
    return { ok: true, offset: forward.shift };
  }

  // 書きはじめから途中まで合っていれば、続きを待つ
  if (modelLength > 40 && lengthRatio > 0.12 && lengthRatio < 0.85) {
    const begun = resampleTo(target.slice(0, Math.max(2, Math.ceil(target.length * Math.min(1, lengthRatio)))), N);
    const part = fit(mine, begun, 0.3);
    if (part.cost <= limit && dist(part.shift, drift) <= rule.offset) return fail('partial');
  }
  return fail('shape');
}
