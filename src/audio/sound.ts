import type { Settings } from '../core/progress.ts';
import { voiced, type Speech } from '../data/rows.ts';

/** 読みあげを中止してから次を頼むまでにあける時間。すぐに頼むと、声が出ないまま消えることがある */
const REST = 120;
/** 頼んでもこの時間内に声が始まらなければ、やり直す */
const LATE = 1500;
const TRIES = 3;

const VOICES = {
  ja: { lang: 'ja-JP', match: /^(ja|jpn)([-_]|$)/i, rate: 0.9, pitch: 1.2 },
  en: { lang: 'en-US', match: /^(en|eng)[-_]US/i, rate: 0.85, pitch: 1.1 },
};
/** Apple の機器の英語には、ロボット声や鈴の音の声も並ぶので、ふつうの声を名前で選ぶ */
const NATURAL = /^(Samantha|Ava|Allison|Susan|Zoe|Nicky|Joelle|Noelle)\b/;

function voiceOf(lang: Speech['lang']): SpeechSynthesisVoice | undefined {
  const list = speechSynthesis.getVoices().filter((v) => VOICES[lang].match.test(v.lang));
  // 英語でほかの声しかなければ、選ばずに機器に任せる
  if (lang === 'en') return list.find((v) => NATURAL.test(v.name));
  // 通信なしで使える声を優先する
  return list.find((v) => v.localService) ?? list[0];
}

/** 読みあげ(端末の日本語と英語の音声)と効果音(その場で合成)。どちらも使えない端末では黙って飛ばす。 */
export class Sound {
  private ctx: AudioContext | null = null;
  /** 再生中に破棄されて途切れるのを防ぐため、参照を持っておく */
  private current: SpeechSynthesisUtterance | null = null;
  /** 次に頼む時刻まで待つタイマーと、声が始まるかを見張るタイマー */
  private timer = 0;
  /** 最後に読みあげを中止した時刻 */
  private stopped = -Infinity;
  private readonly settings: () => Settings;

  constructor(settings: () => Settings) {
    this.settings = settings;
    // 声の一覧は、一度たずねてから読みこまれる機器がある
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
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

  /**
   * 読みあげる。前の読みあげが残っていれば、止めてから読む。
   * 声が多いとうるさいので、使うのは「文字の読み」「クイズの問題と答え」「押して聞くもの」だけにする。
   */
  speak({ text, lang }: Speech): void {
    this.hush();
    if (!this.settings().voice || !('speechSynthesis' in window)) return;
    this.say({ text: lang === 'ja' ? voiced(text) : text, lang }, 1);
  }

  hush(): void {
    clearTimeout(this.timer);
    this.current = null;
    if (!('speechSynthesis' in window)) return;
    if (!speechSynthesis.speaking && !speechSynthesis.pending) return;
    speechSynthesis.cancel();
    this.stopped = performance.now();
  }

  private say(speech: Speech, attempt: number): void {
    // iPad では、最初の1回は触った処理の中で頼まないと声が出ない。待つ必要がなければ、その場で頼む
    const rest = this.stopped + REST - performance.now();
    if (rest > 0) {
      this.timer = window.setTimeout(() => this.say(speech, attempt), rest);
      return;
    }
    const { lang, rate, pitch } = VOICES[speech.lang];
    const u = new SpeechSynthesisUtterance(speech.text);
    // 声の一覧になくても、言語を指定すれば読める機器がある(iPad など)ので、あきらめずに頼む
    u.lang = lang;
    const voice = voiceOf(speech.lang);
    // 選んだ声がうまく動かない機器もあるので、やり直しの最後は機器に任せる
    if (voice && attempt < TRIES) u.voice = voice;
    u.rate = rate;
    u.pitch = pitch;
    this.current = u;
    const again = () => {
      if (this.current !== u) return; // もう次の読みあげに変わっている
      this.hush();
      if (attempt < TRIES) this.say(speech, attempt + 1);
    };
    let started = false;
    u.onstart = () => {
      started = true;
      if (this.current === u) clearTimeout(this.timer);
    };
    u.onend = () => {
      if (!started) again();
      else if (this.current === u) this.current = null;
    };
    u.onerror = () => {
      if (!started) again();
    };
    if (attempt < TRIES) this.timer = window.setTimeout(again, LATE);
    speechSynthesis.speak(u);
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
