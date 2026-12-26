import { expect, test } from 'vitest';
import { draw } from '../src/core/picker.ts';
import { KEY, Store, initialData, parseSave } from '../src/core/progress.ts';
import { allChars } from '../src/data/rows.ts';
import { seeded } from './helpers.ts';

const memory = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

test('範囲をひととおり出すまで同じ文字は出ず、つなぎ目でも続かない', () => {
  const store = new Store(memory());
  const rng = seeded(11);
  const seq: string[] = [];
  while (seq.length < 46 * 4) seq.push(...store.drawRandom(rng));
  for (let k = 0; k < 4; k++) {
    expect(new Set(seq.slice(k * 46, k * 46 + 46)).size).toBe(46);
  }
  seq.forEach((c, i) => i > 0 && expect(c).not.toBe(seq[i - 1]));
});

test('選んだ行だけから出る', () => {
  const store = new Store(memory());
  store.data.script = 'kata';
  store.data.randomRows.kata = ['ya', 'wa'];
  const picked = store.drawRandom(seeded(2));
  expect(picked).toHaveLength(5);
  for (const c of picked) expect('ヤユヨワヲン').toContain(c);
});

test('1文字だけの範囲でも止まらない', () => {
  expect(draw(['あ'], 3).picked).toEqual(['あ', 'あ', 'あ']);
  expect(draw([], 3).picked).toEqual([]);
});

test('行をすべて書くと、シールを1回だけもらえる', () => {
  const store = new Store(memory());
  expect([...'わを'].map((c) => store.recordClear(c))).toEqual([null, null]);
  expect(store.recordClear('ん')).toBe('hira-wa');
  expect(store.recordClear('ん')).toBeNull();
  expect(store.recordClear('が')).toBeNull();
});

test('にがては、つまずきの多い順に最大10文字。上手になると外れる', () => {
  const store = new Store(memory());
  allChars('hira').slice(0, 12).forEach((c, i) => {
    for (let k = 0; k <= i; k++) store.recordMiss(c, 0);
    store.recordClear(c);
  });
  const weak = store.weakChars();
  expect(weak).toHaveLength(10);
  expect(weak[0]).toBe(allChars('hira')[11]);
  const solo = new Store(memory());
  solo.recordMiss('ぬ', 1);
  expect(solo.weakChars()).toEqual(['ぬ']);
  for (let i = 0; i < 3; i++) solo.recordClear('ぬ');
  expect(solo.weakChars()).toEqual([]);
});

test('保存して、同じ内容を読み戻せる', () => {
  const storage = memory();
  const a = new Store(storage);
  a.data.name = 'はなこ';
  a.data.settings.level = 'strict';
  a.recordMiss('あ', 2);
  a.recordClear('あ', new Date('2026-12-26T00:00:00Z'));
  a.drawRandom(seeded(1));
  expect(new Store(storage).data).toEqual(a.data);
  expect(a.data.kana['あ']!.misses).toEqual([0, 0, 1]);
});

test('壊れた記録や、保存が使えない環境でも起動できる', () => {
  for (const bad of [null, '', '{', '[]', '{"version":99}', 'null']) expect(parseSave(bad)).toEqual(initialData());
  const partly = parseSave(JSON.stringify({ version: 1, settings: { level: 'x', count: 7 }, kana: { あ: 3, い: { plays: 'a', misses: [1, null, -2] } }, randomRows: { hira: ['zz'] } }));
  expect(partly.settings).toEqual(initialData().settings);
  expect(partly.kana).toEqual({ い: { plays: 0, cleared: false, misses: [1, 0, 0], lastPlayed: '' } });
  expect(partly.randomRows.hira).toHaveLength(10);
  const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
  const store = new Store(broken);
  expect(store.recordClear('あ')).toBeNull();
  expect(new Store(memory({ [KEY]: 'こわれた' })).data).toEqual(initialData());
});

test('記録を消しても、設定と名前は残る', () => {
  const store = new Store(memory());
  store.data.name = 'たろう';
  store.recordClear('あ');
  store.clearProgress();
  expect(store.data.kana).toEqual({});
  expect(store.data.name).toBe('たろう');
});
