import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import index from '../src/assets/voice/index.json';
import { Sound } from '../src/audio/sound.ts';
import { initialData } from '../src/core/progress.ts';

const settings = { ...initialData().settings };
let log: [event: string, at: number][];
/** 音量を変えた記録。声を止めるときの 0 も入る */
let volumes: number[];
let online: boolean;
let sound: Sound;
let start: number;
const now = () => Math.round(performance.now() - start);

/** どの声も 0.5秒で鳴り終わる、音の出口のまね */
class Context {
  state = 'running';
  currentTime = 0;
  destination = {};
  resume = async () => {};
  decodeAudioData = async (data: ArrayBuffer) => ({ duration: 0.5, text: names.get(new Uint8Array(data).join()) });
  createGain = () => ({ gain: { setTargetAtTime: (to: number) => volumes.push(to) }, connect: (to: unknown) => to });
  createBufferSource() {
    const source = { buffer: null as { text: string } | null, connect: (to: unknown) => to, start: () => log.push([source.buffer!.text, now()]), stop: () => log.push([`止: ${source.buffer!.text}`, now()]) };
    return source;
  }
}
const names = new Map<string, string>();
const files = new Map(['kana', 'letters', 'kanji', 'talk', 'stickers'].map((p) => [p, readFileSync(new URL(`../src/assets/voice/${p}.bin`, import.meta.url))]));
for (const [text, [pack, from, length]] of Object.entries(index as unknown as Record<string, [string, number, number]>)) names.set(new Uint8Array(files.get(pack)!.subarray(from, from + length)).join(), text);

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  log = [];
  volumes = [];
  online = true;
  settings.voice = true;
  vi.stubGlobal('AudioContext', Context);
  vi.stubGlobal('fetch', async (url: string) => {
    if (!online) throw new TypeError('offline');
    const file = files.get(/(\w+)\.bin/.exec(url)![1]!)!;
    return { ok: true, arrayBuffer: async () => new Uint8Array(file).buffer };
  });
  sound = new Sound(() => settings);
  sound.unlock();
  start = performance.now();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('言葉を、間をあけて順に読む。1文字のひらがなは、カタカナと同じ声', async () => {
  void sound.speak(['め', 'じょうず！', 'apple']);
  await pass(3000);
  expect(log.map(([t]) => t)).toEqual(['メ', 'じょうず！', 'apple']);
  expect(log[1]![1] - log[0]![1]).toBeGreaterThan(500);
});

test('次を頼むと、前の声を止め、残りの言葉も読まない', async () => {
  void sound.speak(['ア', 'じょうず！']);
  await pass(100);
  void sound.speak('イ');
  await pass(3000);
  expect(log.map(([t]) => t)).toEqual(['ア', '止: ア', 'イ']);
});

test('遅らせた読みあげは、始まる前でも止められる。止めたあとも、待っている側は先に進める', async () => {
  const done = vi.fn();
  void sound.speak('ア', 900).then(done);
  await pass(500);
  expect(log).toEqual([]);
  sound.hush();
  await pass(3000);
  expect(log).toEqual([]);
  expect(done).toHaveBeenCalled();
});

test('読み終わったことがわかる', async () => {
  const done = vi.fn();
  void sound.speak(['ア', 'イ'], 300).then(done);
  await pass(1200);
  expect(done).not.toHaveBeenCalled();
  await pass(800);
  expect(done).toHaveBeenCalled();
});

test('話している間は効果音を小さくし、終わったら戻す', async () => {
  void sound.speak(['ア', 'イ']);
  await pass(1000);
  expect(volumes.at(-1)).toBeLessThan(1);
  await pass(1000);
  expect(volumes.at(-1)).toBe(1);
});

test('オフのときと、まだ一度も触っていないときは読まない', async () => {
  settings.voice = false;
  await sound.speak('ア');
  settings.voice = true;
  await new Sound(() => settings).speak('ア');
  expect(log).toEqual([]);
});

test('声のファイルを読みこめなくても止まらず、通信が戻れば読む', async () => {
  online = false;
  void sound.speak('ア');
  await pass(1000);
  expect(log).toEqual([]);
  online = true;
  void sound.speak('ア');
  await pass(1000);
  expect(log.map(([t]) => t)).toEqual(['ア']);
});
