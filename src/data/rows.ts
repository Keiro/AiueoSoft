export type Script = 'hira' | 'kata';

export interface Row {
  id: string;
  hira: string;
  color: string;
}

export const ROWS: readonly Row[] = [
  { id: 'a', hira: 'あいうえお', color: '#ff6f91' },
  { id: 'ka', hira: 'かきくけこ', color: '#ff9a3c' },
  { id: 'sa', hira: 'さしすせそ', color: '#e0a800' },
  { id: 'ta', hira: 'たちつてと', color: '#5cbf7a' },
  { id: 'na', hira: 'なにぬねの', color: '#2fb3a3' },
  { id: 'ha', hira: 'はひふへほ', color: '#3ba3dc' },
  { id: 'ma', hira: 'まみむめも', color: '#6c8bea' },
  { id: 'ya', hira: 'やゆよ', color: '#9b7be0' },
  { id: 'ra', hira: 'らりるれろ', color: '#d673c9' },
  { id: 'wa', hira: 'わをん', color: '#f0705a' },
];

const isHira = (c: string) => c >= 'ぁ' && c <= 'ゖ';

export const toKatakana = (text: string) =>
  [...text].map((c) => (isHira(c) ? String.fromCodePoint(c.codePointAt(0)! + 0x60) : c)).join('');

export const rowChars = (row: Row, script: Script): string[] => [
  ...(script === 'hira' ? row.hira : toKatakana(row.hira)),
];

export const allChars = (script: Script): string[] => ROWS.flatMap((r) => rowChars(r, script));

export const scriptOf = (char: string): Script => (isHira(char) ? 'hira' : 'kata');

export function rowOf(char: string): { row: Row; script: Script } | null {
  const script = scriptOf(char);
  const row = ROWS.find((r) => rowChars(r, script).includes(char));
  return row ? { row, script } : null;
}

const SMALL = 'ァィゥェォッャュョ';

/** 読みあげ用。「は」「へ」が助詞として読まれないようカタカナで渡す。 */
export function readingOf(char: string): string {
  if (char === 'ー') return 'のばす ぼう';
  const kata = toKatakana(char);
  if (!SMALL.includes(kata)) return kata;
  return `ちいさい ${String.fromCodePoint(kata.codePointAt(0)! + 1)}`;
}
