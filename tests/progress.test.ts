import { expect, test } from 'vitest';
import { draw } from '../src/core/picker.ts';
import { KEY, Store, initialData, parseSave } from '../src/core/progress.ts';
import { SCRIPTS, allChars } from '../src/data/rows.ts';
import { seeded } from './helpers.ts';

const memory = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

test('範囲をひととおり出すまで同じ文字は出ず、つなぎ目でも続かない', () => {
  const store = new Store(memory());
  const rng = seeded(11);
  const seq: string[] = [];
  while (seq.length < 71 * 4) seq.push(...store.drawRandom(rng));
  for (let k = 0; k < 4; k++) {
    expect(new Set(seq.slice(k * 71, k * 71 + 71)).size).toBe(71);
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
  expect([...'わを'].flatMap((c) => store.recordClear(c))).toEqual([]);
  expect(store.recordClear('ん')).toEqual(['hira-wa']);
  expect(store.recordClear('ん')).toEqual([]);
  expect(store.recordClear('ゃ')).toEqual([]);
  expect([...'がぎぐげご'].flatMap((c) => store.recordClear(c))).toEqual(['hira-ga']);
  expect(store.data.gems).toBe(0); // なぞるだけでは、宝石は増えない
});

test('「じぶんで」で書くと宝石が増え、行がそろうと特別なシールももらえる', () => {
  const store = new Store(memory());
  store.recordClear('わ', 'free');
  store.recordClear('を', 'free');
  expect(store.recordClear('ん', 'trace')).toEqual(['hira-wa']); // なぞりが混ざると、いつものシールだけ
  expect(store.isMastered('ん')).toBe(false);
  expect(store.recordClear('ん', 'free')).toEqual(['hira-wa-gem']);
  expect(store.data.gems).toBe(3);
  store.recordClear('わ', 'free');
  expect(store.data.gems).toBe(3); // もう書けた文字では増えない
  const solo = new Store(memory());
  expect([...'やゆよ'].flatMap((c) => solo.recordClear(c, 'free'))).toEqual(['hira-ya', 'hira-ya-gem']);
});

test('「じぶんで」書ける文字が10増えるたびに、ごほうびシールを1枚もらえる。同じ文字のくり返しは数えない', () => {
  const store = new Store(memory());
  const all = SCRIPTS.flatMap(allChars);
  const milestones = (char: string, step: 'trace' | 'free') => store.recordClear(char, step).filter((id) => id.startsWith('free-'));
  for (const c of all.slice(0, 9)) expect(milestones(c, 'free')).toEqual([]);
  for (let i = 0; i < 30; i++) expect(milestones(all[0]!, 'free')).toEqual([]); // もう書けた文字
  expect(milestones(all[9]!, 'trace')).toEqual([]); // なぞりは数えない
  expect(store.masteredCount).toBe(9);
  expect(milestones(all[9]!, 'free')).toEqual(['free-10']);
  expect(milestones(all[9]!, 'free')).toEqual([]);
  // ひらがなの次はカタカナ。コースがちがっても合わせて数える
  expect(all.slice(10, 120).flatMap((c) => milestones(c, 'free'))).toEqual([20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => `free-${n}`));
  expect(store.masteredCount).toBe(120);
});

test('前の版で、同じ文字をくり返してもらったシールは残る。次からは新しい文字で数える', () => {
  const kana = { あ: { plays: 23, cleared: true, frees: 23, reads: 0, misses: [], lastPlayed: 'x' } };
  const store = new Store(memory({ [KEY]: JSON.stringify({ version: 1, kana, stickers: ['free-10', 'free-20'] }) }));
  expect(store.masteredCount).toBe(1);
  expect(store.recordClear('あ', 'free')).toEqual([]);
  expect(store.recordClear('い', 'free')).toEqual([]);
  expect(store.data.stickers).toEqual(['free-10', 'free-20']);
});

test('漢字を初めて1回で読めると、宝石が増える。同じ漢字では増えない', () => {
  const store = new Store(memory());
  expect(store.recordRead('山')).toBe(true);
  expect(store.data.kana['山']).toMatchObject({ reads: 1, cleared: false });
  expect(store.data.gems).toBe(1);
  expect(store.recordRead('山')).toBe(false);
  expect(store.data.kana['山']!.reads).toBe(2);
  expect(store.data.gems).toBe(1);
});

test('前の版の記録は、なぞりの記録として引き継ぐ', () => {
  const old = { version: 1, name: 'はなこ', script: 'kata', kana: { あ: { plays: 4, cleared: true, misses: [1], lastPlayed: 'x' } }, stickers: ['hira-a', 'kata-wa'], randomRows: { hira: ['a'], kata: ['ka', 'sa'] }, settings: { level: 'normal', count: 10 } };
  const data = parseSave(JSON.stringify(old));
  expect(data).toMatchObject({ name: 'はなこ', script: 'kata', stickers: ['hira-a', 'kata-wa'], gems: 0, settings: { level: 'normal', count: 10 } });
  expect(data.kana['あ']).toEqual({ plays: 4, cleared: true, frees: 0, reads: 0, misses: [1], lastPlayed: 'x' });
  expect(data.randomRows).toMatchObject({ hira: ['a'], kata: ['ka', 'sa'] });
  expect(data.randomRows.kanji).toHaveLength(8);
  expect(data.randomRows.upper).toHaveLength(5);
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
  solo.recordMiss('山', 0);
  expect(solo.weakChars()).toEqual(['ぬ']); // 今のコースの文字だけ
  for (let i = 0; i < 3; i++) solo.recordClear('ぬ');
  expect(solo.weakChars()).toEqual([]);
});

test('保存して、同じ内容を読み戻せる', () => {
  const storage = memory();
  const a = new Store(storage);
  a.data.name = 'はなこ';
  a.data.settings.level = 'strict';
  a.recordMiss('あ', 2);
  a.recordClear('あ', 'free', new Date('2026-12-26T00:00:00Z'));
  a.drawRandom(seeded(1));
  expect(new Store(storage).data).toEqual(a.data);
  expect(a.data.kana['あ']!.misses).toEqual([0, 0, 1]);
});

test('壊れた記録や、保存が使えない環境でも起動できる', () => {
  for (const bad of [null, '', '{', '[]', '{"version":99}', 'null']) expect(parseSave(bad)).toEqual(initialData());
  const partly = parseSave(JSON.stringify({ version: 1, settings: { level: 'x', count: 7 }, kana: { あ: 3, い: { plays: 'a', misses: [1, null, -2] } }, randomRows: { hira: ['zz'] } }));
  expect(partly.settings).toEqual(initialData().settings);
  expect(partly.kana).toEqual({ い: { plays: 0, cleared: false, frees: 0, reads: 0, misses: [1, 0, 0], lastPlayed: '' } });
  expect(partly.randomRows.hira).toHaveLength(15);
  const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
  const store = new Store(broken);
  expect(store.recordClear('あ')).toEqual([]);
  expect(new Store(memory({ [KEY]: 'こわれた' })).data).toEqual(initialData());
});

test('記録を消しても、設定と名前は残る', () => {
  const store = new Store(memory());
  store.data.name = 'たろう';
  store.data.settings.level = 'gentle';
  store.recordClear('あ', 'free');
  store.clearProgress();
  expect(store.data).toMatchObject({ kana: {}, gems: 0, stickers: [], settings: { level: 'gentle' } });
  expect(store.data.name).toBe('たろう');
});
