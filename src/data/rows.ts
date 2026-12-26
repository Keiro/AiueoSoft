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

/** 声を引く見出し。1文字の言葉は、ひらがなとカタカナで同じ声を使う */
export const soundKey = (text: string) => (text.length === 1 ? toKatakana(text) : text);

const SMALL = 'ァィゥェォッャュョ';

/** 文字の読み。英字は、英語の声の見出し(「A.」)にする */
export function speechOf(char: string): string {
  const script = scriptOf(char);
  if (script === 'upper' || script === 'lower') return `${char.toUpperCase()}.`;
  const kanji = kanjiInfo(char);
  if (kanji) return soundKey(kanji.say);
  if (char === 'ー') return 'のばす ぼう';
  const kata = toKatakana(char);
  if (!SMALL.includes(kata)) return kata;
  return `ちいさい ${String.fromCodePoint(kata.codePointAt(0)! + 1)}`;
}

/** 行の名前の読み。英字の行は「A〜E」なので、はじめの文字を読む。カタカナの行は、ひらがなの行と同じ声を使う */
export function rowSpeech(script: Script, { id, title, chars }: Row): string {
  if (script === 'upper' || script === 'lower') return speechOf(chars[0]!);
  return script === 'kata' ? rowsOf('hira').find((r) => r.id === id)!.title : title;
}
