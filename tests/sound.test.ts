import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Sound } from '../src/audio/sound.ts';
import { initialData } from '../src/core/progress.ts';
import { ja } from '../src/data/rows.ts';

/** 実際のブラウザーと同じく、中止した直後に頼まれたものを取りこぼす、読みあげのまね */
class Engine {
  speaking = false;
  pending = false;
  heard: string[] = [];
  asked: { text: string; voice: unknown; lang: string }[] = [];
  /** 頼まれても声を出さない回数 */
  silent = 0;
  voices = [{ name: 'Albert', lang: 'en-US', localService: true }, { name: 'Kyoko', lang: 'ja-JP', localService: true }];
  private cancelled = -Infinity;
  private now: { onend?: () => void } | null = null;
  addEventListener() {}
  getVoices = () => this.voices;
  speak(u: { text: string; lang: string; voice?: unknown; onstart?: () => void; onend?: () => void }) {
    this.asked.push({ text: u.text, voice: u.voice, lang: u.lang });
    this.speaking = true;
    if (performance.now() - this.cancelled < 30 || this.silent-- > 0) return; // 始まらないまま固まる
    this.now = u;
    this.heard.push(u.text);
    u.onstart?.();
    setTimeout(() => {
      if (this.now !== u) return;
      this.speaking = false;
      u.onend?.();
    }, 900);
  }
  cancel() {
    this.speaking = false;
    this.now = null;
    this.cancelled = performance.now();
  }
}

let engine: Engine;
let sound: Sound;
const settings = { ...initialData().settings };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  engine = new Engine();
  settings.voice = true;
  vi.stubGlobal('speechSynthesis', engine);
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; constructor(text: string) { this.text = text; } });
  sound = new Sound(() => settings);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('最初の読みあげは、触った処理の中ですぐに頼む(iPad では、そうしないと声が出ない)', () => {
  sound.speak(ja('ア'));
  expect(engine.heard).toEqual(['ア']);
});

test('読みあげの途中で画面が変わっても、次の文字を必ず読む', () => {
  sound.speak(ja('どの ぎょうに する？'));
  vi.advanceTimersByTime(400);
  sound.hush(); // 画面の切りかえ
  sound.speak(ja('ア'));
  vi.advanceTimersByTime(300);
  expect(engine.heard).toEqual(['どの ぎょうに する？', 'ア']);
});

test('続けて頼まれたら、最後のものだけを読む', () => {
  for (const c of ['ア', 'イ', 'ウ']) sound.speak(ja(c));
  vi.advanceTimersByTime(5000);
  expect(engine.heard).toEqual(['ア', 'ウ']);
  expect(engine.asked).toHaveLength(2); // 読み終わったものを、やり直さない
});

test('声が始まらなければやり直し、最後は声の選択を機器に任せる', () => {
  engine.silent = 2;
  sound.speak(ja('ア'));
  vi.advanceTimersByTime(8000);
  expect(engine.heard).toEqual(['ア']);
  expect(engine.asked.map((a) => !!a.voice)).toEqual([true, true, false]);
  engine.silent = 99;
  sound.speak(ja('イ'));
  vi.advanceTimersByTime(60_000);
  expect(engine.asked.filter((a) => a.text === 'イ')).toHaveLength(3); // いつまでもくり返さない
});

test('オフのときは読まない', () => {
  settings.voice = false;
  sound.speak(ja('ア'));
  vi.advanceTimersByTime(5000);
  expect(engine.asked).toEqual([]);
});

test.each([['日本語がない', [{ name: 'Albert', lang: 'en-US', localService: true }]], ['空', []]])('声の一覧が%sときも、日本語を指定して頼む', (_, voices) => {
  engine.voices = voices;
  new Sound(() => settings).speak(ja('イ'));
  expect(engine.asked).toEqual([{ text: 'イ', voice: undefined, lang: 'ja-JP' }]);
});

test('英語は英語の声で読む。変わった声しかなければ、声は選ばず言語だけを指定する', () => {
  sound.speak({ text: 'A.', lang: 'en' });
  expect(engine.asked.at(-1)).toEqual({ text: 'A.', voice: undefined, lang: 'en-US' });
  vi.advanceTimersByTime(2000);
  const samantha = { name: 'Samantha', lang: 'en-US', localService: true };
  engine.voices.push(samantha);
  sound.speak({ text: 'apple', lang: 'en' });
  expect(engine.asked.at(-1)).toEqual({ text: 'apple', voice: samantha, lang: 'en-US' });
});
