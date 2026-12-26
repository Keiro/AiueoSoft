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

/** 読みあげを鳴らさずに記録する。返す関数は、前に呼んでから読まれたものを [言語, 言葉] で返す */
export async function listen(page: Page): Promise<() => Promise<[string, string][]>> {
  await page.addInitScript(() => {
    const log: [string, string][] = [];
    const engine = {
      speaking: false, pending: false, getVoices: () => [], cancel() {},
      speak(u: SpeechSynthesisUtterance) {
        log.push([u.lang, u.text]);
        u.onstart?.({} as SpeechSynthesisEvent);
        u.onend?.({} as SpeechSynthesisEvent);
      },
    };
    Object.defineProperty(window, 'speechSynthesis', { value: engine });
    Object.assign(window, { heard: () => log.splice(0) });
  });
  return () => page.evaluate(() => (window as unknown as { heard: () => [string, string][] }).heard());
}

export const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('aiueo-soft') ?? '{}'));
