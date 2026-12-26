import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import { flattenPath, resample, type Point } from '../src/core/geometry.ts';

const data: Record<string, string[]> = JSON.parse(readFileSync(new URL('../src/data/strokes.json', import.meta.url), 'utf8'));
export const strokesOf = (char: string): Point[][] => data[char]!.map((d) => resample(flattenPath(d), 8));

/** 線にそって指(マウス)を動かす */
export async function drag(page: Page, points: readonly Point[]): Promise<void> {
  const box = (await page.locator('.pad-svg').boundingBox())!;
  const at = (p: Point) => [box.x + (p[0] / 109) * box.width, box.y + (p[1] / 109) * box.height] as const;
  await page.mouse.move(...at(points[0]!));
  await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(...at(p));
  await page.mouse.up();
}

/** 同じ指の動きを、ページの中でまとめて送る。1コマずつ待たないので、文字数の多いテストで使う */
export const swipe = (page: Page, points: readonly Point[]) =>
  page.locator('.pad-svg').evaluate((svg, pts) => {
    const box = svg.getBoundingClientRect();
    const send = (type: string, p: readonly [number, number]) =>
      svg.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true,
          clientX: box.x + (p[0] / 109) * box.width,
          clientY: box.y + (p[1] / 109) * box.height,
        }),
      );
    send('pointerdown', pts[0]!);
    for (const p of pts.slice(1)) send('pointermove', p);
    send('pointerup', pts.at(-1)!);
  }, points);

export async function write(page: Page, step: 'trace' | 'free', expected?: string, move = drag): Promise<string> {
  const pad = page.locator('.pad');
  await expect(pad).toHaveAttribute('data-step', step);
  await expect(pad).not.toHaveClass(/demoing/);
  await expect(pad).not.toHaveAttribute('data-finished', '1');
  const char = (await pad.getAttribute('data-char'))!;
  if (expected) expect(char).toBe(expected);
  const strokes = strokesOf(char);
  for (const [i, s] of strokes.entries()) {
    await expect(pad).toHaveAttribute('data-stroke', String(i));
    await move(page, s);
  }
  await expect(pad).toHaveAttribute('data-finished', '1');
  return char;
}

export const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).first().click();

export async function seed(page: Page, data: object): Promise<void> {
  await page.addInitScript((d) => {
    if (!localStorage.getItem('aiueo-soft')) localStorage.setItem('aiueo-soft', JSON.stringify(d));
  }, { version: 1, ...data });
}

/** 「なぞる」で一度書けている記録。この文字は「じぶんで」が選べる */
export const traced = (chars: string) =>
  Object.fromEntries([...chars].map((c) => [c, { plays: 1, cleared: true, frees: 0, reads: 0, misses: [], lastPlayed: '' }]));

/** 音声データの目印。ページの中と同じ計算をする */
const markOf = (bytes: Uint8Array) => `${bytes.length}:${bytes.reduce((a, b) => (Math.imul(a, 31) + b) | 0, 7)}`;
const voices = (() => {
  const at = (file: string) => readFileSync(new URL(`../src/assets/voice/${file}`, import.meta.url));
  const index: Record<string, [string, number, number]> = JSON.parse(at('index.json').toString());
  const packs = new Map([...new Set(Object.values(index).map(([p]) => p))].map((p) => [p, at(`${p}.bin`)]));
  return new Map(Object.entries(index).map(([text, [pack, from, length]]) => [markOf(packs.get(pack)!.subarray(from, from + length)), text]));
})();

/** 鳴った声を、音声データから言葉に戻して記録する。声は一瞬で終わらせる。返す関数は、前に呼んでから鳴ったものを返す */
export async function listen(page: Page): Promise<() => Promise<string[]>> {
  await page.addInitScript(() => {
    const log: string[] = [];
    const marks = new WeakMap<AudioBuffer, string>();
    AudioContext.prototype.decodeAudioData = async function (this: AudioContext, data: ArrayBuffer) {
      const bytes = new Uint8Array(data);
      const buffer = this.createBuffer(1, 100, 24000);
      marks.set(buffer, `${bytes.length}:${bytes.reduce((a, b) => (Math.imul(a, 31) + b) | 0, 7)}`);
      return buffer;
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const mark = this.buffer && marks.get(this.buffer);
      if (mark) log.push(mark);
      start.apply(this, args);
    };
    Object.assign(window, { heard: () => log.splice(0) });
  });
  page.on('console', (m) => {
    if (m.text().startsWith('声がありません')) throw new Error(m.text());
  });
  return async () => (await page.evaluate(() => (window as unknown as { heard: () => string[] }).heard())).map((m) => voices.get(m) ?? `知らない声 ${m}`);
}

export const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('aiueo-soft') ?? '{}'));
