import type { Settings } from '../core/progress.ts';
import { voiced } from '../data/rows.ts';

/** 読みあげ(端末の日本語音声)と効果音(その場で合成)。どちらも使えない端末では黙って飛ばす。 */
export class Sound {
  private ctx: AudioContext | null = null;
  private voice: SpeechSynthesisVoice | null = null;
  /** 再生中に破棄されて途切れるのを防ぐため、参照を持っておく */
  private current: SpeechSynthesisUtterance | null = null;
  private readonly settings: () => Settings;

  constructor(settings: () => Settings) {
    this.settings = settings;
    if ('speechSynthesis' in window) {
      this.pickVoice();
      speechSynthesis.addEventListener?.('voiceschanged', () => this.pickVoice());
    }
  }

  /** iPad などは、最初に触ったときに呼ばないと音が出ない。 */
  unlock(): void {
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state !== 'running') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  /** happy: 「じぶんで」で書けたときの、はずんだ声 */
  speak(text: string, mood: 'plain' | 'happy' = 'plain'): void {
    if (!this.settings().voice || !('speechSynthesis' in window)) return;
    if (!this.voice && speechSynthesis.getVoices().length > 0) return; // 日本語の声がない
    const u = new SpeechSynthesisUtterance(voiced(text));
    u.lang = 'ja-JP';
    if (this.voice) u.voice = this.voice;
    u.rate = mood === 'happy' ? 1.05 : 0.9;
    u.pitch = mood === 'happy' ? 1.5 : 1.2;
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    this.current = u;
    u.onend = () => {
      if (this.current === u) this.current = null;
    };
    speechSynthesis.speak(u);
  }

  hush(): void {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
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
    src.connect(band).connect(amp).connect(ctx.destination);
    src.start();
  }
  /** 特別なシールをもらったとき */
  grand = () =>
    this.play([[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.39, 0.32], [880, 0.72, 0.14], [1047, 0.86, 0.14], [1319, 1, 0.3], [1568, 1.3, 0.8], [1047, 1.3, 0.8], [2093, 1.6, 0.6]], 'triangle', 0.2);

  private pickVoice(): void {
    const ja = speechSynthesis.getVoices().filter((v) => /^ja([-_]|$)/i.test(v.lang));
    // 通信なしで使える声を優先する
    this.voice = ja.find((v) => v.localService) ?? ja[0] ?? null;
  }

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
      osc.connect(amp).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + length + 0.02);
    }
  }
}
