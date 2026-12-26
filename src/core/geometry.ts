// 座標はすべて KanjiVG の 109×109 の単位で扱う。
export type Point = readonly [number, number];

export const BOX = 109;

export const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export const lerp = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

export function pathLength(points: readonly Point[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += dist(points[i - 1]!, points[i]!);
  return sum;
}

/** SVG パス(M/L/C/S)を折れ線にする。 */
export function flattenPath(d: string, segments = 40): Point[] {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const points: Point[] = [];
  let i = 0;
  let cur: Point = [0, 0];
  let ctrl: Point | null = null;
  let cmd = '';
  const pair = (relative: boolean): Point => {
    const x = Number(tokens[i++]);
    const y = Number(tokens[i++]);
    if (Number.isNaN(x) || Number.isNaN(y)) throw new Error(`パスを読めません: ${d}`);
    return relative ? [cur[0] + x, cur[1] + y] : [x, y];
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i]!)) cmd = tokens[i++]!;
    const rel = cmd === cmd.toLowerCase();
    switch (cmd.toUpperCase()) {
      case 'M':
      case 'L':
        cur = pair(rel);
        points.push(cur);
        ctrl = null;
        cmd = rel ? 'l' : 'L';
        break;
      case 'C':
      case 'S': {
        const from = cur;
        const c1: Point =
          cmd.toUpperCase() === 'C'
            ? pair(rel)
            : ctrl
              ? [2 * from[0] - ctrl[0], 2 * from[1] - ctrl[1]]
              : from;
        const c2 = pair(rel);
        const to = pair(rel);
        for (let k = 1; k <= segments; k++) {
          const t = k / segments;
          const u = 1 - t;
          const mix = (n: 0 | 1) =>
            u ** 3 * from[n] + 3 * u * u * t * c1[n] + 3 * u * t * t * c2[n] + t ** 3 * to[n];
          points.push([mix(0), mix(1)]);
        }
        ctrl = c2;
        cur = to;
        break;
      }
      default:
        throw new Error(`対応していないコマンド ${cmd}: ${d}`);
    }
  }
  return points;
}

/** 折れ線を step ごとの等間隔の点にする(最後の点は必ず残す)。 */
export function resample(points: readonly Point[], step = 1): Point[] {
  const out: Point[] = [points[0]!];
  let carry = 0;
  for (let i = 1; i < points.length; i++) {
    let a = points[i - 1]!;
    const b = points[i]!;
    let len = dist(a, b);
    while (len > 0 && carry + len >= step) {
      a = lerp(a, b, (step - carry) / len);
      out.push(a);
      len = dist(a, b);
      carry = 0;
    }
    carry += len;
  }
  const last = points[points.length - 1]!;
  if (dist(out[out.length - 1]!, last) > 1e-6) out.push(last);
  return out;
}

/** 折れ線をちょうど n 個の等間隔の点にする。 */
export function resampleTo(points: readonly Point[], n: number): Point[] {
  const total = pathLength(points);
  if (total === 0) return Array.from({ length: n }, () => points[0]!);
  const out: Point[] = [];
  let i = 1;
  let walked = 0;
  for (let k = 0; k < n; k++) {
    const target = (total * k) / (n - 1);
    while (i < points.length - 1 && walked + dist(points[i - 1]!, points[i]!) < target) {
      walked += dist(points[i - 1]!, points[i]!);
      i++;
    }
    const a = points[i - 1]!;
    const b = points[i]!;
    const len = dist(a, b);
    out.push(len === 0 ? b : lerp(a, b, Math.min(1, (target - walked) / len)));
  }
  return out;
}

/** 半濁音の丸のような、始点と終点が重なる小さな画。向きを問わない。 */
export const isSmallCircle = (points: readonly Point[], length: number) =>
  length < 50 && dist(points[0]!, points[points.length - 1]!) < 0.3 * length;

export function centroid(points: readonly Point[]): Point {
  let x = 0;
  let y = 0;
  for (const p of points) {
    x += p[0];
    y += p[1];
  }
  return [x / points.length, y / points.length];
}
