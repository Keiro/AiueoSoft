import { rowOf } from '../data/rows.ts';
import { BETTER, CURIOUS, FIRST, HELPING, HINT, LOCKED, MADE_IT, NEAR, NEVER_GIVE_UP, PERFECT, PROUD, SHOUT, STREAKS, streakLine, TRY, WHICH_WORD } from '../data/talk.ts';
import { chick } from './chick.ts';
import { art, h } from './dom.ts';
import { GEM } from './treasures.ts';

/** 同じ言葉が続かないように、1つ選ぶ */
export function picker(): (words: readonly string[]) => string {
  let last = '';
  return (words) => {
    const pool = words.length > 1 ? words.filter((w) => w !== last) : words;
    last = pool[Math.floor(Math.random() * pool.length)]!;
    return last;
  };
}

export interface Feat {
  /** この文字を「じぶんで」で書けたのが初めてか */
  first: boolean;
  /** 書けるまでにつまずいた回数 */
  misses: number;
  /** つづけて「じぶんで」で書けた回数 */
  streak: number;
}

export function praiseFor({ first, misses, streak }: Feat, pick: (words: readonly string[]) => string): { shout: string; line: string } {
  const line = pick(misses > 0 ? NEVER_GIVE_UP : first ? FIRST : PROUD);
  if (STREAKS.includes(streak)) return { shout: streakLine(streak), line };
  return { shout: misses > 0 ? MADE_IT : pick([...SHOUT, ...PERFECT]), line };
}

/** ほめ言葉の下に出す、文字への興味を広げるひとこと */
export const curiousAbout = (char: string, pick: (words: readonly string[]) => string): string =>
  pick(rowOf(char) && !'をヲ'.includes(char) ? [...CURIOUS, WHICH_WORD] : CURIOUS);

export interface Miss {
  why: 'start' | 'reverse' | 'order' | 'lost' | 'shape';
  /** 同じ画で、何回目のつまずきか */
  count: number;
  /** 前の回より、お手本に近づいた */
  better: boolean;
  /** お手本にかなり近い */
  near: boolean;
}

/** うまくいかなかったときの励まし。「じょうずになった」「おしい」は、本当にそうだったときだけ言う */
export function encourage({ why, count, better, near }: Miss, pick: (words: readonly string[]) => string): [string, string] {
  if (count % 3 === 0) return HELPING;
  return [pick(better ? BETTER : near && why === 'shape' ? NEAR : TRY), HINT[why]];
}

/** 吹き出しに出る言葉のすべて(画面のはみ出しを確かめるテストで使う) */
export const LINES: [string, string][] = [
  ...[...PROUD, ...FIRST, ...NEVER_GIVE_UP].flatMap((a): [string, string][] => [...CURIOUS, WHICH_WORD].map((b) => [a, b])),
  ...[...BETTER, ...NEAR, ...TRY].flatMap((a): [string, string][] => Object.values(HINT).map((b) => [a, b])),
  LOCKED,
  encourage({ why: 'shape', count: 3, better: false, near: false }, (w) => w[0]!),
];

const HANAMARU = (() => {
  // うずまきから、花びらを一周かく
  const at = (r: number, a: number) => `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
  let d = `M${at(4, 0)}`;
  for (let i = 1; i <= 160; i++) d += `L${at(4 + i * 0.155, i * 0.09)}`;
  const petals = 8;
  const turn = 160 * 0.09;
  for (let i = 0; i < petals; i++) {
    const a = turn + (i * 2 * Math.PI) / petals;
    const b = turn + ((i + 1) * 2 * Math.PI) / petals;
    d += `${i ? '' : `L${at(30, a)}`}C${at(52, a)} ${at(52, b)} ${at(30, b)}`;
  }
  return d;
})();

/** 書く場所の上に重ねる、花丸とほめ言葉。first: 初めて書けた文字なので、宝石も出す */
export const partyPanel = (shout: string, first: boolean): HTMLElement =>
  h(
    'div',
    { class: 'party', 'aria-hidden': 'true' },
    art('0 0 100 100', `<path class="edge" pathLength="1" d="${HANAMARU}"/><path pathLength="1" d="${HANAMARU}"/>`, 'hanamaru'),
    h('p', { class: 'shout' }, ...[...shout].map((c, i) => h('span', { style: `--i:${i}` }, c === ' ' ? '\u00a0' : c))),
    first && art('0 0 100 112', GEM, 'gem pop'),
    // 色ちがいのひよこたちが、飛びはねて応援する
    h('div', { class: 'friends' }, ...['pink', 'mint', 'sky', 'violet'].map((c) => chick(`hop ${c}`))),
  );
