import { kanjiInfo, toKana } from './kanji.ts';
import { LETTER_NAMES, LETTER_WORDS } from './letters.ts';
import { scriptOf } from './rows.ts';

/** 練習中に出す「よみかたカード」の中身。かなは文字がそのまま読みなので、カードはない。 */
export interface Info {
  yomi: string;
  pic: string;
  words: string[];
  /** カードを押したときに、つづけて読みあげる言葉 */
  say: string[];
}

export function infoOf(char: string): Info | null {
  const kanji = kanjiInfo(char);
  if (kanji) {
    const { yomi, pic, words, say } = kanji;
    return { yomi, pic, words, say: [say, ...words.map(toKana)] };
  }
  const script = scriptOf(char);
  if (script !== 'upper' && script !== 'lower') return null;
  const name = LETTER_NAMES[char.toUpperCase()]!;
  const { word, kana, pic } = LETTER_WORDS[char.toUpperCase()]!;
  return { yomi: name, pic, words: [`{${word}|${kana}}`], say: [`${char.toUpperCase()}.`, word] };
}
