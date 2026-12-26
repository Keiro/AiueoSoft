import type { KanjiInfo } from '../data/kanji.ts';
import { shuffle, type Rng } from './picker.ts';

/**
 * 正解1つと、まちがい2つを混ぜて返す。
 * 日と火(どちらも「ひ」)のように、同じ読みや同じ絵のものは一緒に出さない。同じ仲間から先に選ぶ。
 */
export function choicesFor(target: KanjiInfo, near: readonly KanjiInfo[], all: readonly KanjiInfo[], rng: Rng = Math.random): KanjiInfo[] {
  const out = [target];
  for (const group of [near, all]) {
    for (const k of shuffle(group, rng)) {
      if (out.length < 3 && out.every((o) => o.say !== k.say && o.pic !== k.pic)) out.push(k);
    }
  }
  return shuffle(out, rng);
}
