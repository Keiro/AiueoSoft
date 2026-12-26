import { expect, test } from 'vitest';
import { Store, initialData, type SaveData } from '../src/core/progress.ts';
import { exportCode, importCode, mergeSave } from '../src/core/transfer.ts';
import { SCRIPTS, allChars } from '../src/data/rows.ts';

const played = (): SaveData => {
  const store = new Store(null);
  store.data.name = 'はなこ';
  store.data.script = 'kata';
  store.data.settings.level = 'gentle';
  store.data.randomRows.hira = ['ga'];
  for (const c of 'あいうえお') store.recordClear(c, 'free');
  store.recordMiss('か', 2);
  store.recordClear('か', 'trace');
  store.recordRead('山');
  return store.data;
};
const dated = (d: SaveData) => ({ ...d, kana: Object.fromEntries(Object.entries(d.kana).map(([c, r]) => [c, { ...r, lastPlayed: r.lastPlayed.slice(0, 10) }])) });

test('ひっこしコードで、記録・シール・宝石・名前・設定がそのまま移る', async () => {
  const data = played();
  const moved = mergeSave(initialData(), (await importCode(await exportCode(data)))!);
  expect(moved).toEqual({ ...dated(data), randomQueue: {}, lastRandom: null });
  expect(moved.stickers).toEqual(['hira-a', 'hira-a-gem']);
});

test('全部の文字を書いた記録でも、貼りつけやすい文字だけの、短いコードになる', async () => {
  const store = new Store(null);
  for (const c of SCRIPTS.flatMap(allChars)) for (let i = 0; i < 3; i++) (store.recordMiss(c, i % 2), store.recordClear(c, 'free'));
  const code = await exportCode(store.data);
  expect(code).toMatch(/^AIUEO1-[\w-]+$/);
  expect(code.length).toBeLessThan(6000);
  expect(await importCode(code)).toMatchObject({ gems: store.data.gems, stickers: store.data.stickers });
});

test('改行や前後の文が混ざっても読める。切れたコードやちがう文は、とりこまない', async () => {
  const code = await exportCode(played());
  const folded = `ひっこしコード:\n${code.replace(/(.{40})/g, '$1\n ')}\n`;
  expect((await importCode(folded))?.name).toBe('はなこ');
  const other = code.slice(0, 60) + (code[60] === 'A' ? 'B' : 'A') + code.slice(61);
  for (const bad of ['', 'こんにちは', 'AIUEO1-', 'AIUEO1-abc', code.slice(0, -20), other]) expect(await importCode(bad), bad.slice(0, 20)).toBeNull();
});

test('今の記録は減らず、2回とりこんでも増えない', () => {
  const mine = played();
  mine.kana['あ'] = { plays: 9, cleared: true, frees: 0, reads: 0, misses: [3], lastPlayed: '2027-01-01' };
  mine.stickers = ['hira-a', 'kata-a'];
  mine.gems = 50;
  const theirs = played();
  theirs.kana['あ'] = { plays: 2, cleared: true, frees: 2, reads: 0, misses: [1, 4], lastPlayed: '2026-12-26' };
  theirs.name = '';
  const once = mergeSave(mine, theirs);
  expect(once.kana['あ']).toEqual({ plays: 9, cleared: true, frees: 2, reads: 0, misses: [3, 4], lastPlayed: '2027-01-01' });
  expect(once).toMatchObject({ name: 'はなこ', gems: 50, stickers: ['hira-a', 'kata-a', 'hira-a-gem'] });
  expect(mergeSave(once, theirs)).toEqual(once);
});
