import { dist, isSmallCircle, lerp, type Point } from './geometry.ts';
import { TRACE, type Level } from './levels.ts';

export type MoveResult = 'tracing' | 'done' | 'reverse';

/** 向きを確かめる短い画の長さ */
const SHORT = 60;

/**
 * 「なぞる」の判定。お手本の線の上に現在位置 s を持ち、指に合わせて前へ進める。
 * 少し先までしか探さないので、線が交わる文字でも飛ばず、近道もできない。
 */
export class TraceJudge {
  private s = 0;
  private first: Point | null = null;
  private last: Point | null = null;
  private travelled = 0;
  private lost = false;
  private readonly end: number;
  private readonly need: number;
  private readonly startRadius: number;
  private readonly rule: (typeof TRACE)[Level];
  /** 長さ 1 ごとに等間隔で並べたお手本の点 */
  private readonly points: readonly Point[];

  constructor(points: readonly Point[], level: Level) {
    this.points = points;
    this.rule = TRACE[level];
    this.end = points.length - 1;
    // 濁点のような短い点は、半分ほど動けばよい
    this.need = this.end - Math.min((this.end < 16 ? 0.55 : 0.4) * this.end, Math.max(10, 0.1 * this.end));
    // はしどうしが近い短い画(「た」の3画目など)は、終わりのほうから書きはじめられないように円を小さくする
    const chord = dist(points[0]!, points[this.end]!);
    const apart = this.end < SHORT && !isSmallCircle(points, this.end) ? 0.6 * chord : Infinity;
    this.startRadius = this.isDot ? this.rule.start * 0.8 : Math.min(this.rule.start, Math.max(10, Math.min(0.5 * this.end, apart)));
  }

  /** i の点のような、ごく短い画。触れるだけで書けたことにする */
  get isDot(): boolean {
    return this.end < 8;
  }

  /** どこまで書けたか(長さ) */
  get progress(): number {
    return this.s;
  }

  /** 次に指を置く場所 */
  get target(): Point {
    return this.points[this.s]!;
  }

  down(p: Point): boolean {
    this.lost = false;
    const radius = this.s === 0 ? this.startRadius : this.rule.start;
    if (dist(p, this.target) > radius) return false;
    if (this.s === 0) {
      this.first = p;
      this.travelled = 0;
    }
    this.last = p;
    return true;
  }

  move(p: Point): MoveResult {
    if (!this.last || !this.first) return 'tracing';
    // 指が速く動いても飛ばさないよう、間を細かく補う
    const from = this.last;
    const gap = dist(from, p);
    const steps = Math.max(1, Math.ceil(gap / 2));
    for (let k = 1; k <= steps; k++) this.advance(lerp(from, p, k / steps));
    this.travelled += gap;
    this.last = p;

    if (this.s < this.need || this.travelled < 0.5 * this.need) return 'tracing';
    if (this.isReversed(p)) {
      this.reset();
      return 'reverse';
    }
    this.s = this.end;
    return 'done';
  }

  /** 指を離した。線から大きく外れていたら true。位置は残るので続きから書ける。 */
  up(): boolean {
    this.last = null;
    return this.lost;
  }

  reset(): void {
    this.s = 0;
    this.first = this.last = null;
    this.travelled = 0;
    this.lost = false;
  }

  private advance(p: Point): void {
    let best = Infinity;
    let at = this.s;
    for (let k = this.s; k <= Math.min(this.end, this.s + this.rule.window); k++) {
      const d = dist(p, this.points[k]!);
      if (d < best) {
        best = d;
        at = k;
      }
    }
    if (best <= this.rule.tolerance) this.s = at;
    else if (best > this.rule.tolerance * 1.8) this.lost = true;
  }

  private isReversed(p: Point): boolean {
    if (this.end >= SHORT || isSmallCircle(this.points, this.end)) return false;
    const a = this.points[0]!;
    const b = this.points[this.end]!;
    const f = this.first!;
    return (p[0] - f[0]) * (b[0] - a[0]) + (p[1] - f[1]) * (b[1] - a[1]) <= 0;
  }
}
