import { infoOf } from '../data/info.ts';
import { hasKana } from '../data/kana.ts';
import { toKana } from '../data/kanji.ts';
import { COURSES, SCRIPTS, allChars, rowSpeech, soundKey, speechOf } from '../data/rows.ts';
import { allTalk } from '../data/talk.ts';
import { STICKERS } from '../ui/stickers.ts';

/** 五十音の表にはないが、名前の練習に出てくる文字 */
const EXTRA = [...'ぁぃぅぇぉっゃゅょァィゥェォッャュョヴー'].filter(hasKana);

/** アプリが読みあげる言葉のすべて。声のファイルごとに分ける(1つの声は、最初に出てくるファイルにだけ入れる) */
export function voiceScript(): Record<string, string[]> {
  const chars = SCRIPTS.flatMap(allChars);
  const infos = (script: 'upper' | 'kanji') => allChars(script).map((c) => infoOf(c)!);
  const packs: Record<string, string[]> = {
    kana: [...allChars('hira'), ...allChars('kata'), ...EXTRA].map(speechOf),
    letters: infos('upper').flatMap((i) => i.say),
    kanji: infos('kanji').flatMap((i) => [...i.say, ...i.words.map(toKana)]),
    talk: [...allTalk(), ...COURSES.map((c) => c.label), ...COURSES.flatMap((c) => c.rows.map((r) => rowSpeech(c.id, r)))],
    stickers: STICKERS.map((s) => s.label),
  };
  if (chars.some((c) => !Object.values(packs).flat().includes(speechOf(c)))) throw new Error('読みのない文字があります');
  const seen = new Set<string>();
  return Object.fromEntries(
    Object.entries(packs).map(([pack, texts]) => [pack, texts.map(soundKey).filter((t) => !seen.has(t) && seen.add(t))]),
  );
}
