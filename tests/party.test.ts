import { expect, test } from 'vitest';
import { allTalk, WHICH_WORD } from '../src/data/talk.ts';
import { curiousAbout, encourage, picker, praiseFor } from '../src/ui/party.ts';

test('同じ言葉は続けて出ない', () => {
  const pick = picker();
  let last = '';
  for (let i = 0; i < 200; i++) {
    const word = pick(['あ', 'い', 'う']);
    expect(word).not.toBe(last);
    last = word;
  }
});

test('ほめ言葉は、つづけて書けた回数と、あきらめなかったことを伝える', () => {
  const pick = (words: readonly string[]) => words.join('|');
  expect(praiseFor({ first: true, misses: 0, streak: 3 }, pick).shout).toBe('3かい れんぞく！');
  expect(praiseFor({ first: true, misses: 0, streak: 4 }, pick).shout).toContain('すごーい！');
  expect(praiseFor({ first: true, misses: 0, streak: 1 }, pick).line).toContain('はじめて');
  const after = praiseFor({ first: true, misses: 2, streak: 1 }, pick);
  expect(after.shout).toBe('できたー！');
  expect(after.line).toContain('あきらめなくて');
  // 1回でもつまずいたら「パーフェクト」とは言わない
  expect(after.shout).not.toContain('パーフェクト');
});

test('励ましは、本当にそうだったときだけ「じょうずになった」「おしい」と言う', () => {
  const pick = (words: readonly string[]) => words.join('|');
  const say = (o: Partial<Parameters<typeof encourage>[0]>) => encourage({ why: 'shape', count: 1, better: false, near: false, ...o }, pick);
  expect(say({})[0]).toContain('チャレンジ');
  expect(say({}).join()).not.toMatch(/さっきより|おしい/);
  expect(say({ better: true, count: 2 })[0]).toContain('さっきより');
  expect(say({ near: true })[0]).toContain('おしい');
  expect(say({ why: 'reverse' })[1]).toBe('むきを かえて みよう');
  expect(say({ why: 'order' })[1]).toBe('さきに こっちだよ');
  expect(say({ count: 3 })).toEqual(['ひよこも てつだうよ！', 'うすい せんを なぞってね']);
});

test('「この じの つく ことばは？」は、答えが見つかる文字でだけ聞く', () => {
  const words = (char: string) => curiousAbout(char, (list) => list.join('|'));
  for (const c of 'あんぱアA山') expect(words(c), c).toContain(WHICH_WORD);
  for (const c of 'をヲっャー') expect(words(c), c).not.toContain(WHICH_WORD);
});

test('ひよこは、シールまでの回数や、シールをもらえることを話さない', () => {
  expect(allTalk().filter((t) => /シール|スタンプ|ほうせき|あと .*かい/.test(t))).toEqual(['シールちょう']);
});
