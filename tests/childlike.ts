import { centroid, resample, type Point } from '../src/core/geometry.ts';

/**
 * 子どもが見ないで書いた線に近づけた軌跡を作る。
 * 大きさ・縦横の比・かたむき・位置がずれ、ゆっくりゆれ、終わりが短い / 長い / 向きがちがう。
 */
export function childlike(model: readonly Point[], rng: () => number, amount = 1): Point[] {
  const between = (a: number, b: number) => a + rng() * (b - a);
  const n = model.length - 1;
  let pts = model.map((p): [number, number] => [p[0], p[1]]);

  if (n >= 30) {
    // 終わりの3割を曲げて、短くするか長くする
    const from = Math.round(n * 0.7);
    const bend = (between(-35, 35) * amount * Math.PI) / 180;
    const [bx, by] = pts[from]!;
    for (let k = from; k <= n; k++) {
      const a = (bend * (k - from)) / (n - from);
      const [x, y] = pts[k]!;
      pts[k] = [bx + (x - bx) * Math.cos(a) - (y - by) * Math.sin(a), by + (x - bx) * Math.sin(a) + (y - by) * Math.cos(a)];
    }
    const tail = between(-0.25, 0.2) * amount;
    if (tail < 0) pts = pts.slice(0, Math.round(n * (1 + tail)) + 1);
    else {
      const [ex, ey] = pts[n]!;
      const [px, py] = pts[n - 5]!;
      for (let k = 1; k <= n * tail * 0.6; k++) pts.push([ex + ((ex - px) / 5) * k, ey + ((ey - py) / 5) * k]);
    }
  }

  const c = centroid(model);
  const sx = 1 + between(-0.2, 0.25) * amount;
  const sy = 1 + between(-0.2, 0.25) * amount;
  const lean = (between(-8, 8) * amount * Math.PI) / 180;
  const dx = between(-7, 7) * amount;
  const dy = between(-7, 7) * amount;
  const wave = Math.min(3.5, n * 0.12) * amount;
  const f1 = between(0.04, 0.12);
  const f2 = between(0.04, 0.12);
  const p1 = between(0, 6);
  const p2 = between(0, 6);
  const out = pts.map(([x, y], k): Point => {
    const u = (x - c[0]) * sx + wave * Math.sin(k * f1 + p1);
    const v = (y - c[1]) * sy + wave * Math.sin(k * f2 + p2);
    return [c[0] + dx + u * Math.cos(lean) - v * Math.sin(lean), c[1] + dy + u * Math.sin(lean) + v * Math.cos(lean)];
  });
  return resample(out, 3);
}
