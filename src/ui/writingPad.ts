import { judgeFree } from '../core/freeJudge.ts';
import { BOX, dist, pathLength, type Point } from '../core/geometry.ts';
import type { Level } from '../core/levels.ts';
import { TraceJudge } from '../core/traceJudge.ts';
import { getKana, type Kana, type Stroke } from '../data/kana.ts';
import { scriptOf } from '../data/rows.ts';
import { h, s } from './dom.ts';
import { strokeWidth } from './glyph.ts';

export type Step = 'trace' | 'free';
export type Trouble = 'start' | 'reverse' | 'order' | 'lost' | 'shape' | 'more';

export interface PadEvents {
  /** i 画目を待っている */
  onWait(i: number): void;
  onStroke(i: number): void;
  /** 書こうとしてつまずいた */
  onMiss(i: number, why: Exclude<Trouble, 'more'>, attempt: { count: number; better: boolean; near: boolean }): void;
  /** 違う場所に触れた、途中で指を離した、など(つまずきには数えない) */
  onNudge(why: Trouble): void;
  onComplete(): void;
}

const WIDTH = 10;
const DEMO_SPEED = 62; // 1秒に進む長さ
const JOIN = 22; // 途中で離した線の、続きとみなす近さ
const NEAR = 14; // これより近ければ「おしい」
const HELP_AFTER = 3; // この回数つまずくごとに、その画のお手本を動かす

const toPath = (points: readonly Point[]): string => {
  const f = (p: Point) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  if (points.length < 3) return `M${points.map(f).join('L')}`;
  let d = `M${f(points[0]!)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    d += `Q${f(a)} ${f([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])}`;
  }
  return `${d}L${f(points.at(-1)!)}`;
};

/** 書く場所の下にひく線。英字は四線(下から2番目が基準線)、ほかは十字 */
function ruledLines(char: string): SVGPathElement[] {
  const across = (y: number, cls: string) => s('path', { class: cls, d: `M4,${y}H${BOX - 4}` });
  const script = scriptOf(char);
  if (script === 'upper') return [across(17, 'rule'), across(54.5, 'rule dash'), across(92, 'rule base')];
  if (script === 'lower') return [across(8, 'rule'), across(36, 'rule dash'), across(72, 'rule base'), across(101, 'rule')];
  return [s('path', { class: 'cross', d: `M${BOX / 2},4V${BOX - 4}M4,${BOX / 2}H${BOX - 4}` })];
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 指で書く場所。入力を受けて判定し、結果を描く。 */
export class WritingPad {
  readonly el: HTMLElement;
  private readonly svg: SVGSVGElement;
  private readonly lines = s('g', {});
  private readonly guide = s('g', { class: 'guide' });
  private readonly done = s('g', { class: 'done' });
  private readonly active = s('g', { class: 'active' });
  private readonly marker = s('g', { class: 'marker' });
  private readonly demoLayer = s('g', { class: 'demo' });
  private readonly events: PadEvents;

  private kana: Kana | null = null;
  private step: Step = 'trace';
  private level: Level = 'easy';
  private index = 0;
  private misses = 0;
  /** 前の回の、お手本からの遠さ(「じぶんで」) */
  private gap = Infinity;
  private finished = false;

  private judge: TraceJudge | null = null;
  private ink: SVGPathElement | null = null;
  private drawn: Point[] = [];
  private offsets: Point[] = [];
  /** 途中で指を離した線。近くから書きはじめたら、続きとしてつなげる */
  private partial: Point[] | null = null;

  private pointer: number | null = null;
  private mode: 'write' | 'astray' | 'ignore' = 'ignore';
  private astray: { why: Exclude<Trouble, 'more'>; from: Point; moved: number } | null = null;
  private rect: DOMRect | null = null;
  private penUntil = 0;

  private demoRun = 0;
  private fullDemo = false;

  constructor(events: PadEvents) {
    this.events = events;
    this.svg = s(
      'svg',
      { viewBox: `0 0 ${BOX} ${BOX}`, class: 'pad-svg' },
      this.lines,
      this.guide,
      this.done,
      this.active,
      this.demoLayer,
      this.marker,
    );
    this.el = h('div', { class: 'pad' }, this.svg);
    this.el.addEventListener('pointerdown', this.onDown);
    this.el.addEventListener('pointermove', this.onMove);
    this.el.addEventListener('pointerup', this.onUp);
    this.el.addEventListener('pointercancel', this.onCancel);
    this.el.addEventListener('lostpointercapture', this.onCancel);
    // iPad の拡大鏡や文字選択を止める
    this.el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }

  load(char: string, step: Step, level: Level): void {
    this.stopDemo();
    this.kana = getKana(char);
    this.step = step;
    this.level = level;
    this.index = 0;
    this.finished = false;
    this.offsets = [];
    this.partial = null;
    this.pointer = null;
    this.lines.replaceChildren(...ruledLines(char));
    this.el.dataset.char = char;
    this.el.dataset.step = step;
    delete this.el.dataset.finished;
    this.done.replaceChildren();
    this.guide.replaceChildren(...(step === 'trace' ? this.shape() : []));
    this.begin();
  }

  /** 1文字ぶんのお手本を動かす。途中で止められたら false。 */
  async demo(): Promise<boolean> {
    if (!this.kana) return false;
    this.stopDemo();
    const run = ++this.demoRun;
    this.fullDemo = true;
    this.el.classList.add('demoing');
    this.demoLayer.append(s('g', { class: 'guide' }, ...this.shape()));
    await wait(350);
    for (let i = 0; i < this.kana.strokes.length; i++) {
      if (!(await this.animate(i, run, true))) return false;
      await wait(320);
    }
    await wait(600);
    if (run !== this.demoRun) return false;
    this.stopDemo();
    return true;
  }

  stopDemo(): void {
    this.demoRun++;
    this.fullDemo = false;
    this.el.classList.remove('demoing');
    this.demoLayer.replaceChildren();
  }

  private get stroke(): Stroke {
    return this.kana!.strokes[this.index]!;
  }

  private shape(): SVGPathElement[] {
    return this.kana!.strokes.map((st, i) => s('path', { d: st.d, 'stroke-width': this.width(i) }));
  }

  private width(i = this.index): number {
    return strokeWidth(this.kana!, i, WIDTH);
  }

  private begin(): void {
    this.misses = 0;
    this.gap = Infinity;
    if (this.step === 'free') this.guide.replaceChildren();
    this.partial = null;
    this.el.dataset.stroke = String(this.index);
    this.active.replaceChildren();
    this.marker.replaceChildren();
    this.judge = null;
    if (this.step === 'trace') {
      const st = this.stroke;
      this.judge = new TraceJudge(st.points, this.level);
      this.ink = s('path', { d: st.d, class: 'ink', 'stroke-width': this.width() });
      this.active.append(this.ink, ...this.route(st));
      this.drawInk();
      this.mark(false);
    }
    this.events.onWait(this.index);
  }

  /** 点線と矢印 */
  private route(st: Stroke): SVGElement[] {
    const pts = st.points;
    const arrow = (at: number) => {
      const p = pts[at]!;
      const q = pts[Math.max(0, at - 4)]!;
      const deg = (Math.atan2(p[1] - q[1], p[0] - q[0]) * 180) / Math.PI;
      return s('path', { class: 'arrow', d: 'M-3,-3L0,0L-3,3', transform: `translate(${p[0]},${p[1]}) rotate(${deg})` });
    };
    const end = pts.length - 1;
    return [
      s('path', { class: 'route', d: st.d }),
      ...(end > 70 ? [arrow(Math.round(end * 0.5))] : []),
      arrow(end),
    ];
  }

  private drawInk(): void {
    const at = this.judge!.progress;
    this.ink!.style.visibility = at < 1 ? 'hidden' : 'visible';
    this.ink!.style.strokeDasharray = `${at} 9999`;
  }

  /** 次に指を置く場所の印 */
  private mark(glow: boolean): void {
    const [x, y] = this.judge ? this.judge.target : this.stroke.points[0]!;
    const fresh = !this.judge || this.judge.progress === 0;
    this.marker.replaceChildren(
      s('circle', { class: glow ? 'halo glow' : 'halo', cx: x, cy: y, r: 9 }),
      s('circle', { class: 'dot', cx: x, cy: y, r: fresh ? 5.6 : 4 }),
      ...(fresh ? [s('text', { x, y: y + 2.9 }, String(this.index + 1))] : []),
    );
  }

  private toPoint(e: PointerEvent): Point {
    const r = this.rect!;
    return [((e.clientX - r.left) / r.width) * BOX, ((e.clientY - r.top) / r.height) * BOX];
  }

  private onDown = (e: PointerEvent): void => {
    if (this.pointer !== null || this.finished || this.fullDemo || !this.kana) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // ペンを使っている間は、画面に置いた手のひらを無視する
    const now = performance.now();
    if (e.pointerType === 'pen') this.penUntil = now + 3000;
    else if (e.pointerType === 'touch' && now < this.penUntil) return;

    e.preventDefault();
    this.stopDemo();
    this.pointer = e.pointerId;
    this.rect = this.svg.getBoundingClientRect();
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      // すでに離れた指など。取れなくても続けられる
    }
    const p = this.toPoint(e);

    if (this.step === 'free') {
      this.mode = 'write';
      const before = this.partial;
      this.partial = null;
      if (before && dist(before.at(-1)!, p) <= JOIN) {
        this.drawn = [...before, p];
        this.marker.replaceChildren();
        this.ink!.setAttribute('d', toPath(this.drawn));
        return;
      }
      if (before) this.marker.replaceChildren();
      this.drawn = [p];
      this.ink = s('path', { class: 'ink', 'stroke-width': this.width() * 0.8, d: toPath([p, p]) });
      this.active.replaceChildren(this.ink);
      return;
    }
    if (this.judge!.down(p)) {
      if (this.judge!.isDot) {
        this.mode = 'ignore';
        this.acceptTrace();
        return;
      }
      this.mode = 'write';
      this.marker.replaceChildren();
    } else {
      this.mode = 'astray';
      const why = this.diagnose(p);
      this.astray = { why, from: p, moved: 0 };
      this.mark(true);
      this.events.onNudge(why);
    }
  };

  private onMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointer) return;
    if (e.pointerType === 'pen') this.penUntil = performance.now() + 3000;
    const batch = e.getCoalescedEvents?.() ?? [];
    for (const ev of batch.length > 0 ? batch : [e]) {
      if (this.mode === 'ignore') return;
      this.follow(this.toPoint(ev));
    }
  };

  private follow(p: Point): void {
    if (this.mode === 'astray') {
      const a = this.astray!;
      a.moved += dist(a.from, p);
      a.from = p;
      return;
    }
    if (this.step === 'free') {
      if (dist(this.drawn.at(-1)!, p) < 0.6) return;
      this.drawn.push(p);
      this.ink!.setAttribute('d', toPath(this.drawn));
      return;
    }
    const result = this.judge!.move(p);
    this.drawInk();
    if (result === 'tracing') return;
    this.mode = 'ignore'; // 書き終えたら、指を離すまでの動きは見ない
    if (result === 'reverse') this.miss('reverse');
    else this.acceptTrace();
  }

  private acceptTrace(): void {
    this.accept(s('path', { d: this.stroke.d, 'stroke-width': this.width() }));
  }

  private onUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointer) return;
    const mode = this.mode;
    this.release();
    if (mode === 'astray') {
      if (this.astray!.moved >= 12) this.miss(this.astray!.why);
    } else if (mode === 'write') {
      if (this.step === 'free') this.checkFree();
      else if (this.judge!.up()) this.miss('lost');
      else this.mark(false);
    }
  };

  /** 着信などで途切れたときは、つまずきに数えずに待ち直す。 */
  private onCancel = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointer) return;
    const mode = this.mode;
    this.release();
    if (mode !== 'write') return;
    if (this.step === 'free') this.active.replaceChildren();
    else {
      this.judge!.up();
      this.mark(false);
    }
  };

  private release(): void {
    this.pointer = null;
    this.mode = 'ignore';
  }

  private checkFree(): void {
    const model = this.stroke.points;
    // i の点は、触れるだけでよい。ほかの画は、触れただけなら書いたことにしない
    if (model.length > 8 && pathLength(this.drawn) < Math.min(5, 0.4 * (model.length - 1))) {
      this.active.replaceChildren();
      return;
    }
    const n = this.offsets.length;
    const drift: Point = n
      ? [this.offsets.reduce((a, o) => a + o[0], 0) / n, this.offsets.reduce((a, o) => a + o[1], 0) / n]
      : [0, 0];
    // うすい線を出して手伝っているあいだは、いちばんやさしく見る
    const level = this.misses >= HELP_AFTER ? 'gentle' : this.level;
    const result = judgeFree(this.drawn, this.kana!.strokes.map((st) => st.points), this.index, level, drift);
    if (result.ok) {
      this.offsets.push(result.offset);
      this.accept(this.ink!);
    } else if (result.reason === 'partial') {
      this.partial = this.drawn;
      const [cx, cy] = this.drawn.at(-1)!;
      this.marker.replaceChildren(s('circle', { class: 'halo glow', cx, cy, r: 7 }));
      this.events.onNudge('more');
    } else {
      const wrong = this.ink!;
      wrong.classList.add('fade');
      setTimeout(() => wrong.remove(), 600);
      this.miss(result.reason, result.gap);
    }
  }

  private accept(path: SVGPathElement): void {
    path.setAttribute('class', '');
    this.done.append(path);
    const i = this.index++;
    this.events.onStroke(i);
    if (this.index < this.kana!.strokes.length) {
      this.begin();
      return;
    }
    this.finished = true;
    this.active.replaceChildren();
    this.marker.replaceChildren();
    // 見比べられるように、お手本を薄く重ねる
    if (this.step === 'free') this.guide.replaceChildren(...this.shape());
    this.el.dataset.finished = '1';
    this.events.onComplete();
  }

  private miss(why: Exclude<Trouble, 'more'>, gap = Infinity): void {
    this.misses++;
    if (this.step === 'trace') this.drawInk();
    if (this.step === 'trace' || why !== 'shape' || this.misses >= 2) this.mark(true);
    // はっきり近づいたときだけ「じょうずになった」と伝える
    this.events.onMiss(this.index, why, { count: this.misses, better: this.gap < Infinity && gap < this.gap * 0.85, near: gap < NEAR });
    this.gap = gap;
    if (this.misses % HELP_AFTER !== 0) return;
    // 「じぶんで」では、その画だけうすい線を出しておき、必ず書けるように手伝う
    if (this.step === 'free') this.guide.replaceChildren(s('path', { d: this.stroke.d, 'stroke-width': this.width() }));
    void this.help();
  }

  private async help(): Promise<void> {
    this.stopDemo();
    const run = ++this.demoRun;
    await wait(500);
    if (run !== this.demoRun) return;
    if (await this.animate(this.index, run, false)) {
      await wait(400);
      if (run === this.demoRun) this.stopDemo();
    }
  }

  private diagnose(p: Point): Exclude<Trouble, 'more'> {
    if (this.judge!.progress > 0) return 'start';
    const here = dist(p, this.stroke.points[0]!);
    for (const later of this.kana!.strokes.slice(this.index + 1)) {
      const d = dist(p, later.points[0]!);
      if (d < 14 && d < here) return 'order';
    }
    return dist(p, this.stroke.points.at(-1)!) < 14 ? 'reverse' : 'start';
  }

  /** お手本の1画を動かす。止められたら false。 */
  private animate(i: number, run: number, numbered: boolean): Promise<boolean> {
    if (run !== this.demoRun) return Promise.resolve(false);
    const st = this.kana!.strokes[i]!;
    const end = st.points.length - 1;
    const line = s('path', { d: st.d, class: 'demo-ink', 'stroke-width': this.width(i) });
    const pen = s('circle', { class: 'pen', r: 5 });
    const start = st.points[0]!;
    this.demoLayer.append(line);
    if (numbered) {
      this.demoLayer.querySelectorAll('.num').forEach((n) => n.remove());
      this.demoLayer.append(
        s('g', { class: 'num' }, s('circle', { cx: start[0], cy: start[1], r: 5.6 }), s('text', { x: start[0], y: start[1] + 2.9 }, String(i + 1))),
      );
    }
    this.demoLayer.append(pen);
    const ms = Math.max(450, (end / DEMO_SPEED) * 1000);
    return new Promise((resolve) => {
      let from: number | null = null;
      const frame = (now: number) => {
        if (run !== this.demoRun) return resolve(false);
        from ??= now;
        const at = end * Math.min(1, (now - from) / ms);
        const [x, y] = st.points[Math.round(at)]!;
        line.style.visibility = at < 1 ? 'hidden' : 'visible';
        line.style.strokeDasharray = `${at} 9999`;
        pen.setAttribute('cx', String(x));
        pen.setAttribute('cy', String(y));
        if (at < end) requestAnimationFrame(frame);
        else {
          pen.remove();
          resolve(true);
        }
      };
      requestAnimationFrame(frame);
    });
  }
}
