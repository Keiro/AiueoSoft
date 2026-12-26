import { expect, test } from 'vitest';
import { BOX } from '../src/core/geometry.ts';
import { directionHint, getKana, hasKana } from '../src/data/kana.ts';
import { ROWS, allChars, readingOf, rowOf } from '../src/data/rows.ts';

// 設計書 付録の画数
const COUNTS = `
あ3 い2 う2 え2 お3 か3 き4 く1 け3 こ2 さ3 し1 す2 せ3 そ1 た4 ち2 つ1 て1 と2 な4 に3 ぬ2 ね2 の1
は3 ひ1 ふ4 へ1 ほ4 ま3 み2 む3 め2 も3 や3 ゆ2 よ2 ら2 り2 る1 れ2 ろ1 わ2 を3 ん1
ア2 イ2 ウ3 エ3 オ3 カ2 キ3 ク2 ケ3 コ2 サ3 シ3 ス2 セ2 ソ2 タ3 チ3 ツ3 テ3 ト2 ナ2 ニ2 ヌ2 ネ4 ノ1
ハ2 ヒ2 フ1 ヘ1 ホ4 マ2 ミ3 ム2 メ2 モ3 ヤ2 ユ2 ヨ3 ラ2 リ2 ル2 レ1 ロ3 ワ2 ヲ3 ン2`
  .trim()
  .split(/\s+/)
  .map((t) => [t[0]!, Number(t[1])] as const);

test('ひらがな46文字とカタカナ46文字が、五十音の順にそろっている', () => {
  expect([...allChars('hira'), ...allChars('kata')]).toEqual(COUNTS.map(([c]) => c));
  expect(ROWS.map((r) => r.hira[0]).join('')).toBe('あかさたなはまやらわ');
});

test.each(COUNTS)('%s は %i 画', (char, n) => {
  expect(getKana(char).strokes).toHaveLength(n);
});

test('濁音・半濁音は、もとの文字の画に点か丸を足した画数になる', () => {
  for (const [voiced, base, add] of [['がぎぐげござじずぜぞだぢづでどばびぶべぼ', 'かきくけこさしすせそたちつてとはひふへほ', 2], ['ぱぴぷぺぽ', 'はひふへほ', 1]] as const) {
    [...voiced].forEach((c, i) => {
      const kata = (x: string) => String.fromCodePoint(x.codePointAt(0)! + 0x60);
      for (const f of [(x: string) => x, kata]) {
        expect(getKana(f(c)).strokes.length, f(c)).toBe(getKana(f([...base][i]!)).strokes.length + add);
      }
    });
  }
});

test('小さい字とのばす音もある', () => {
  for (const c of 'ぁぃぅぇぉっゃゅょァィゥェォッャュョヴー') expect(hasKana(c), c).toBe(true);
});

test('すべての点が枠の中にある', () => {
  for (const c of [...allChars('hira'), ...allChars('kata')])
    for (const s of getKana(c).strokes)
      for (const [x, y] of s.points) {
        expect(x > 0 && x < BOX && y > 0 && y < BOX, c).toBe(true);
      }
});

test('向きの案内', () => {
  const hint = (c: string, n: number) => directionHint(getKana(c).strokes[n - 1]!.points);
  expect(hint('あ', 1)).toBe('ひだりから みぎへ');
  expect(hint('あ', 2)).toBe('うえから したへ');
  expect(hint('あ', 3)).toBe('ぐるっと かこう');
  expect(hint('の', 1)).toBe('ぐるっと かこう');
  expect(hint('ノ', 1)).toBe('ななめ したへ');
  expect(hint('シ', 3)).toBe('したから うえへ');
  expect(hint('ツ', 3)).toBe('ななめ したへ');
  expect(hint('ニ', 2)).toBe('ひだりから みぎへ');
});

test('読みと行', () => {
  expect(readingOf('は')).toBe('ハ');
  expect(readingOf('ゃ')).toBe('ちいさい ヤ');
  expect(readingOf('ッ')).toBe('ちいさい ツ');
  expect(rowOf('ん')?.row.id).toBe('wa');
  expect(rowOf('ン')?.script).toBe('kata');
  expect(rowOf('が')).toBeNull();
});
