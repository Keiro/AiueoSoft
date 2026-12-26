import { kanjiInfo, toKana } from './kanji.ts';
import { LETTER_NAMES, LETTER_WORDS } from './letters.ts';
import { ja, scriptOf, type Speech } from './rows.ts';

/** 練習中に出す「よみかたカード」の中身。かなは文字がそのまま読みなので、カードはない。 */
export interface Info {
  yomi: string;
  pic: string;
  words: string[];
  /** カードを押したときに読みあげる言葉 */
  say: Speech;
}

export function infoOf(char: string): Info | null {
  const kanji = kanjiInfo(char);
  if (kanji) {
    const { yomi, pic, words, say } = kanji;
    return { yomi, pic, words, say: ja([say, ...words.map(toKana)].join('。')) };
  }
  const script = scriptOf(char);
  if (script !== 'upper' && script !== 'lower') return null;
  const name = LETTER_NAMES[char.toUpperCase()]!;
  const { word, kana, pic } = LETTER_WORDS[char.toUpperCase()]!;
  return { yomi: name, pic, words: [`{${word}|${kana}}`], say: { text: `${char.toUpperCase()}. ${word}`, lang: 'en' } };
}
