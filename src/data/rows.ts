import { KANJI_ROWS, kanjiInfo } from './kanji.ts';

export type Script = 'hira' | 'kata' | 'upper' | 'lower' | 'kanji';

export interface Row {
  id: string;
  title: string;
  chars: string[];
  color: string;
}

export interface Course {
  id: Script;
  label: string;
  /** 切り替えのボタンに出す、短い名前 */
  short: string;
  /** ホームのタイトルに出す文字 */
  sample: string[];
  rows: Row[];
}

const COLORS = ['#ff6f91', '#ff9a3c', '#e0a800', '#5cbf7a', '#2fb3a3', '#3ba3dc', '#6c8bea', '#9b7be0', '#d673c9', '#f0705a', '#e0559a', '#4f9f6f', '#4a7fd0', '#c98a2b', '#a05fc0'];

const isHira = (c: string) => c >= 'ぁ' && c <= 'ゖ';
const isKata = (c: string) => c >= 'ァ' && c <= 'ー';
/** 名前の練習に使える文字の種類か */
export const isKana = (c: string) => isHira(c) || isKata(c);

export const toKatakana = (text: string) =>
  [...text].map((c) => (isHira(c) ? String.fromCodePoint(c.codePointAt(0)! + 0x60) : c)).join('');

const GOJUON: [string, string][] = [
  ['a', 'あいうえお'], ['ka', 'かきくけこ'], ['sa', 'さしすせそ'], ['ta', 'たちつてと'], ['na', 'なにぬねの'],
  ['ha', 'はひふへほ'], ['ma', 'まみむめも'], ['ya', 'やゆよ'], ['ra', 'らりるれろ'], ['wa', 'わをん'],
  // 濁音と半濁音
  ['ga', 'がぎぐげご'], ['za', 'ざじずぜぞ'], ['da', 'だぢづでど'], ['ba', 'ばびぶべぼ'], ['pa', 'ぱぴぷぺぽ'],
];
const LETTERS: [string, string][] = [['ae', 'ABCDE'], ['fj', 'FGHIJ'], ['ko', 'KLMNO'], ['pt', 'PQRST'], ['uz', 'UVWXYZ']];
const LETTER_COLORS = [0, 1, 3, 5, 7].map((i) => COLORS[i]!);

const kanaRows = (convert: (s: string) => string): Row[] =>
  GOJUON.map(([id, text], i) => {
    const chars = [...convert(text)];
    return { id, title: `${chars[0]}ぎょう`, chars, color: COLORS[i]! };
  });
const letterRows = (convert: (s: string) => string): Row[] =>
  LETTERS.map(([id, text], i) => {
    const chars = [...convert(text)];
    return { id, title: `${chars[0]}〜${chars.at(-1)}`, chars, color: LETTER_COLORS[i]! };
  });

export const COURSES: readonly Course[] = [
  { id: 'hira', label: 'ひらがな', short: 'ひらがな', sample: [...'あいうえお'], rows: kanaRows((s) => s) },
  { id: 'kata', label: 'カタカナ', short: 'カタカナ', sample: [...'アイウエオ'], rows: kanaRows(toKatakana) },
  { id: 'upper', label: 'おおもじ', short: 'ABC', sample: [...'ABCDE'], rows: letterRows((s) => s) },
  { id: 'lower', label: 'こもじ', short: 'abc', sample: [...'abcde'], rows: letterRows((s) => s.toLowerCase()) },
  {
    id: 'kanji',
    label: 'かんじ',
    short: 'かんじ',
    sample: [...'山川日月花'],
    rows: KANJI_ROWS.map((r, i) => ({ id: r.id, title: r.title, chars: r.items.map((k) => k.char), color: COLORS[i]! })),
  },
];

export const SCRIPTS: readonly Script[] = COURSES.map((c) => c.id);

export const courseOf = (script: Script): Course => COURSES.find((c) => c.id === script)!;
export const rowsOf = (script: Script): Row[] => courseOf(script).rows;
export const allChars = (script: Script): string[] => rowsOf(script).flatMap((r) => r.chars);

export function scriptOf(char: string): Script {
  if (isHira(char)) return 'hira';
  if (isKata(char)) return 'kata';
  if (char >= 'A' && char <= 'Z') return 'upper';
  if (char >= 'a' && char <= 'z') return 'lower';
  return 'kanji';
}

export function rowOf(char: string): { row: Row; script: Script } | null {
  const script = scriptOf(char);
  const row = rowsOf(script).find((r) => r.chars.includes(char));
  return row ? { row, script } : null;
}

/** 「ひ。おひさま」の「ひ」のような1文字だけの言葉を、カタカナにする(助詞などと読まれないように) */
export const voiced = (text: string) =>
  text.replace(/(^|[。、])([ぁ-ん])(?=$|[。、])/g, (_, before: string, c: string) => before + toKatakana(c));

const SMALL = 'ァィゥェォッャュョ';

/** 読みあげる言葉と、どちらの声で読むか */
export interface Speech {
  text: string;
  lang: 'ja' | 'en';
}
export const ja = (text: string): Speech => ({ text, lang: 'ja' });

/** 文字の読み。英字は英語の声で読む */
export function speechOf(char: string): Speech {
  const script = scriptOf(char);
  // 「A」だけだと「capital A」と読む声があるので、点をつけて文字の名前だけにする
  if (script === 'upper' || script === 'lower') return { text: `${char.toUpperCase()}.`, lang: 'en' };
  return ja(kanaReading(char));
}

/** 「は」「へ」が助詞として読まれないようカタカナで渡す。 */
function kanaReading(char: string): string {
  if (kanjiInfo(char)) return voiced(kanjiInfo(char)!.say);
  if (char === 'ー') return 'のばす ぼう';
  const kata = toKatakana(char);
  if (!SMALL.includes(kata)) return kata;
  return `ちいさい ${String.fromCodePoint(kata.codePointAt(0)! + 1)}`;
}
