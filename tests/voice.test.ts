import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { hashOf, isEnglish, readings } from '../scripts/voice-recipe.ts';
import { voiceScript } from '../src/audio/script.ts';

const at = (path: string) => new URL(`../src/assets/voice/${path}`, import.meta.url);
const index: Record<string, [string, number, number]> = JSON.parse(readFileSync(at('index.json'), 'utf8'));
const made: Record<string, string> = JSON.parse(readFileSync(at('made.json'), 'utf8'));
const packs = voiceScript();
const texts = Object.values(packs).flat();

test('読みあげる言葉には、すべて読みがある(data/voice.json)。使わない読みは残っていない', () => {
  const ja = texts.filter((t) => !isEnglish(t));
  expect(ja.filter((t) => !readings[t])).toEqual([]);
  expect(Object.keys(readings).filter((t) => !ja.includes(t))).toEqual([]);
  // 高さの下がり目(')が、区切りごとに1つある
  for (const t of ja) for (const phrase of readings[t]!.split(/[/、]/)) expect(phrase, t).toMatch(/^[ァ-ヶー_]+'[ァ-ヶー_]*？?$/);
});

test('声は、今の言葉・読み・声の設定で作ったもの(違っていたら npm run voice)', () => {
  expect(Object.keys(index).sort()).toEqual([...texts].sort());
  expect(texts.filter((t) => made[t] !== hashOf(t))).toEqual([]);
});

test('声のファイルに、すき間なく MP3 が並んでいる', () => {
  for (const [pack, list] of Object.entries(packs)) {
    const file = readFileSync(at(`${pack}.bin`));
    let end = 0;
    for (const t of list) {
      const [name, from, length] = index[t]!;
      expect([name, from], t).toEqual([pack, end]);
      expect(file[from]! === 0xff && (file[from + 1]! & 0xe0) === 0xe0, `${t} が MP3 の先頭から始まる`).toBe(true);
      // 48kbps なので 1秒が 6000バイト。長さが 0.2〜6秒に収まる
      expect(length / 6000, t).toBeGreaterThan(0.2);
      expect(length / 6000, t).toBeLessThan(6);
      end += length;
    }
    expect(end).toBe(file.length);
  }
});
