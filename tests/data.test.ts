import { expect, test } from 'vitest';
import { BOX } from '../src/core/geometry.ts';
import { directionHint, getKana, hasKana } from '../src/data/kana.ts';
import { infoOf } from '../src/data/info.ts';
import { KANJI_ROWS, rubyParts, toKana } from '../src/data/kanji.ts';
import { SCRIPTS, allChars, ja, rowOf, rowsOf, scriptOf, speechOf, voiced } from '../src/data/rows.ts';
import { isDrawn } from '../src/ui/pictures.ts';

// 設計書 付録の画数
const COUNTS = `
あ3 い2 う2 え2 お3 か3 き4 く1 け3 こ2 さ3 し1 す2 せ3 そ1 た4 ち2 つ1 て1 と2 な4 に3 ぬ2 ね2 の1
は3 ひ1 ふ4 へ1 ほ4 ま3 み2 む3 め2 も3 や3 ゆ2 よ2 ら2 り2 る1 れ2 ろ1 わ2 を3 ん1
ア2 イ2 ウ3 エ3 オ3 カ2 キ3 ク2 ケ3 コ2 サ3 シ3 ス2 セ2 ソ2 タ3 チ3 ツ3 テ3 ト2 ナ2 ニ2 ヌ2 ネ4 ノ1
ハ2 ヒ2 フ1 ヘ1 ホ4 マ2 ミ3 ム2 メ2 モ3 ヤ2 ユ2 ヨ3 ラ2 リ2 ル2 レ1 ロ3 ワ2 ヲ3 ン2`
  .trim()
  .split(/\s+/)
  .map((t) => [t[0]!, Number(t.slice(1))] as const);

// 漢字は学習指導要領の1年生の画数。英字はこのソフトで決めた書き方の画数
const MORE = `
一1 二2 三3 四5 五4 六4 七2 八2 九2 十2 日4 月4 火4 水4 木4 金8 土3 山3 川3 石5 空8 雨8 人2 口3 目5 耳6 手4 足7
大3 中4 小3 上3 下3 犬4 虫6 貝7 花7 竹6 子3 女3 男7 白5 赤7 青8
A3 B2 C1 D2 E4 F3 G2 H3 I3 J1 K2 L1 M2 N2 O1 P2 Q2 R3 S1 T2 U1 V1 W1 X2 Y2 Z1
a1 b1 c1 d1 e1 f2 g1 h1 i2 j2 k2 l1 m1 n1 o1 p1 q1 r1 s1 t2 u1 v1 w1 x2 y2 z1`
  .trim()
  .split(/\s+/)
  .map((t) => [t[0]!, Number(t.slice(1))] as const);

const DAKU = 'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ';

test('ひらがなとカタカナは、五十音の46文字のあとに、濁音と半濁音の25文字が続く', () => {
  const kana = COUNTS.map(([c]) => c);
  expect(allChars('hira')).toEqual([...kana.slice(0, 46), ...DAKU]);
  expect(allChars('kata')).toEqual([...kana.slice(46), ...[...DAKU].map((c) => String.fromCodePoint(c.codePointAt(0)! + 0x60))]);
  expect(rowsOf('hira').map((r) => r.chars[0]).join('')).toBe('あかさたなはまやらわがざだばぱ');
});

test('漢字44文字と、アルファベットの大文字・小文字がそろっている', () => {
  expect([...allChars('kanji'), ...allChars('upper'), ...allChars('lower')]).toEqual(MORE.map(([c]) => c));
});

test.each([...COUNTS, ...MORE])('%s は %i 画', (char, n) => {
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
  for (const c of SCRIPTS.flatMap(allChars))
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
  expect(hint('i', 2)).toBe('ちょんと てんを うとう');
});

test('読みと行', () => {
  expect(speechOf('は')).toEqual(ja('ハ'));
  expect(speechOf('ゃ')).toEqual(ja('ちいさい ヤ'));
  expect(speechOf('ッ')).toEqual(ja('ちいさい ツ'));
  expect(rowOf('ん')?.row.id).toBe('wa');
  expect(rowOf('ン')?.script).toBe('kata');
  expect(rowOf('が')?.row.id).toBe('ga');
  expect(rowOf('ポ')).toMatchObject({ script: 'kata', row: { id: 'pa' } });
  expect(speechOf('ぎ')).toEqual(ja('ギ'));
  expect(rowOf('ゃ')).toBeNull();
  expect(speechOf('山')).toEqual(ja('やま'));
  expect(speechOf('日')).toEqual(ja('ヒ')); // 1文字の読みは、助詞などと読まれないようカタカナで渡す
  expect(voiced('ひ。おひさま。にちようび')).toBe('ヒ。おひさま。にちようび');
  expect(voiced('それは、め')).toBe('それは、メ');
  // 英字とことばは英語の声で読む。「B」だけだと「capital B」と読む声があるので、点をつける
  for (const c of 'bB') expect(speechOf(c)).toEqual({ text: 'B.', lang: 'en' });
  expect(infoOf('b')!.say).toEqual({ text: 'B. bus', lang: 'en' });
  expect(infoOf('山')!.say).toEqual(ja('やま。やまのぼり。ふじさん'));
  expect(rowOf('月')?.row.id).toBe('week');
  for (const script of SCRIPTS) for (const c of allChars(script)) expect(scriptOf(c), c).toBe(script);
});

test('漢字とアルファベットには、読みと絵とことばがある。ふりがなは、かなだけ', () => {
  for (const c of [...allChars('kanji'), ...allChars('upper'), ...allChars('lower')]) {
    const info = infoOf(c)!;
    expect(info.pic && info.words.length, c).toBeTruthy();
    if (/^[a-z]/.test(info.pic)) expect(isDrawn(info.pic), `${c} の絵 ${info.pic}`).toBe(true);
  }
  for (const { items } of KANJI_ROWS)
    for (const k of items) {
      expect(k.words, k.char).toHaveLength(2);
      for (const text of [k.yomi, ...k.words]) {
        expect(toKana(text), text).toMatch(/^[ぁ-んァ-ヶー]+$/);
        expect(text, 'ことばに、その漢字が入っている').toContain(`{${k.char}|`);
        // ふりがなのない漢字を残さない
        for (const p of rubyParts(text)) if (!p.ruby) expect(p.text, text).toMatch(/^[ぁ-んァ-ヶー]+$/);
      }
    }
  expect(infoOf('あ')).toBeNull();
});
