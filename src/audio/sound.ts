import index from '../assets/voice/index.json';
import type { Settings } from '../core/progress.ts';
import { soundKey } from '../data/rows.ts';

/** 言葉 → 声の入っているファイルと、その中の場所(scripts/build-voice.ts で作る) */
const CLIPS = index as unknown as Record<string, [pack: string, from: number, length: number]>;
const FILES = import.meta.glob<string>('../assets/voice/*.bin', { query: '?url', import: 'default', eager: true });
/** つづけて読むときの、言葉と言葉の間(ミリ秒) */
const GAP = 180;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** 読みあげ(先に作っておいた、ひよこの声と英語の声)と効果音(その場で合成)。どちらも使えない端末では黙って飛ばす。 */
export class Sound {
  private ctx: AudioContext | null = null;
  /** 効果音の出口。ひよこが話している間は小さくする */
  private effects: GainNode | null = null;
  private readonly packs = new Map<string, Promise<ArrayBuffer | null>>();
  /** 今鳴っている声 */
  private voice: { source: AudioBufferSourceNode; amp: GainNode } | null = null;
  /** 読みあげを頼まれるか止められるたびに増やす。待っている間に変わっていたら、前の読みあげはやめる */
  private turn = 0;
  private readonly settings: () => Settings;

  constructor(settings: () => Settings) {
    this.settings = settings;
  }

  /** iPad などは、最初に触ったときに呼ばないと音が出ない。 */
  unlock(): void {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.effects = this.ctx.createGain();
        this.effects.connect(this.ctx.destination);
      }
      if (this.ctx.state !== 'running') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  /** 声のファイルを先に読みこんでおく */
  preload(): void {
    for (const pack of new Set(Object.values(CLIPS).map(([p]) => p))) void this.load(pack);
  }

  /**
   * 言葉を順に読みあげる。前の読みあげが残っていれば、止めてから読む。
   * after: 効果音と重ならないように、読みはじめを遅らせる時間。読み終わるか、途中で止められたら終わる。
   */
  async speak(texts: string | readonly string[], after = 0): Promise<void> {
    this.hush();
    const { ctx, turn } = this;
    // まだ一度も触っていなければ、音は出せない
    if (!ctx || !this.settings().voice) return;
    const clips = [texts].flat().map((text) => this.clip(ctx, text));
    if (after) await wait(after);
    for (const next of clips) {
      const buffer = await next;
      if (turn !== this.turn) return;
      if (!buffer) continue;
      const source = ctx.createBufferSource();
      const amp = ctx.createGain();
      source.buffer = buffer;
      source.connect(amp).connect(ctx.destination);
      source.start();
      this.voice = { source, amp };
      this.soften(true);
      // 画面が隠れるなどで音が止まっても先に進めるよう、鳴り終わりの知らせではなく長さで待つ
      await wait(buffer.duration * 1000 + GAP);
      if (turn !== this.turn) return;
    }
    this.voice = null;
    this.soften(false);
  }

  hush(): void {
    this.turn++;
    if (!this.voice || !this.ctx) return;
    const { source, amp } = this.voice;
    this.voice = null;
    this.soften(false);
    // 急に切ると「プツッ」と鳴るので、すばやく小さくしてから止める
    amp.gain.setTargetAtTime(0, this.ctx.currentTime, 0.015);
    source.stop(this.ctx.currentTime + 0.08);
  }

  private soften(on: boolean): void {
    // 1画書けたときの短い音まで消さないよう、少しずつ小さくする
    this.effects?.gain.setTargetAtTime(on ? 0.4 : 1, this.ctx!.currentTime, 0.1);
  }

  private load(pack: string): Promise<ArrayBuffer | null> {
    const known = this.packs.get(pack);
    if (known) return known;
    const loading = fetch(FILES[`../assets/voice/${pack}.bin`]!)
      .then((res) => (res.ok ? res.arrayBuffer() : null), () => null)
      .then((data) => {
        if (!data) this.packs.delete(pack); // 通信が戻ったら、次に読むときにやり直す
        return data;
      });
    this.packs.set(pack, loading);
    return loading;
  }

  private async clip(ctx: AudioContext, text: string): Promise<AudioBuffer | null> {
    const at = CLIPS[soundKey(text)];
    if (!at) {
      console.warn(`声がありません: ${text}`);
      return null;
    }
    const [pack, from, length] = at;
    const data = await this.load(pack);
    return data && ctx.decodeAudioData(data.slice(from, from + length)).catch(() => null);
  }

  tap = () => this.play([[660, 0, 0.07]], 'sine', 0.12);
  stroke = () => this.play([[784, 0, 0.09], [1175, 0.07, 0.14]], 'sine', 0.18);
  /** つまずいたときの、責めない小さな音 */
  hint = () => this.play([[440, 0, 0.12], [392, 0.1, 0.16]], 'sine', 0.1);
  success = () => this.play([[523, 0, 0.14], [659, 0.1, 0.14], [784, 0.2, 0.14], [1047, 0.3, 0.35]], 'triangle', 0.22);
  fanfare = () =>
    this.play([[523, 0, 0.12], [523, 0.13, 0.12], [523, 0.26, 0.12], [784, 0.4, 0.3], [659, 0.7, 0.16], [784, 0.86, 0.16], [1047, 1.02, 0.55]], 'triangle', 0.22);

  /** 「じぶんで」で書けたときの、宝石がこぼれるような音 */
  sparkle = () =>
    this.play([[784, 0, 0.12], [988, 0.09, 0.12], [1175, 0.18, 0.12], [1568, 0.27, 0.3], [1319, 0.5, 0.1], [1568, 0.59, 0.1], [1976, 0.68, 0.12], [2349, 0.78, 0.6]], 'triangle', 0.2);
  /** うまくいかなかったときの、「もう一回！」とはずむ音 */
  cheerUp = () => this.play([[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.2]], 'sine', 0.14);
  /** 拍手 */
  applause(seconds = 1.8): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.settings().sound) return;
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(rate * seconds), rate);
    const out = buffer.getChannelData(0);
    for (let k = 0; k < seconds * 42; k++) {
      const from = Math.floor(Math.random() * (out.length - rate * 0.03));
      const loud = (0.3 + Math.random() * 0.7) * (1 - (from / out.length) ** 3);
      for (let i = 0; i < rate * 0.025; i++) out[from + i]! += (Math.random() * 2 - 1) * loud * Math.exp(-i / (rate * 0.005));
    }
    const src = ctx.createBufferSource();
    const band = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    src.buffer = buffer;
    band.type = 'bandpass';
    band.frequency.value = 1700;
    band.Q.value = 0.7;
    amp.gain.value = 0.35;
    src.connect(band).connect(amp).connect(this.effects!);
    src.start();
  }
  /** 特別なシールをもらったとき */
  grand = () =>
    this.play([[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.39, 0.32], [880, 0.72, 0.14], [1047, 0.86, 0.14], [1319, 1, 0.3], [1568, 1.3, 0.8], [1047, 1.3, 0.8], [2093, 1.6, 0.6]], 'triangle', 0.2);

  private play(notes: [freq: number, at: number, length: number][], type: OscillatorType, gain: number): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.settings().sound) return;
    for (const [freq, at, length] of notes) {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      const t = ctx.currentTime + at;
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(gain, t + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.001, t + length);
      osc.connect(amp).connect(this.effects!);
      osc.start(t);
      osc.stop(t + length + 0.02);
    }
  }
}
