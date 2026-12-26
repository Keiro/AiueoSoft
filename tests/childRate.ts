import { judgeFree } from '../src/core/freeJudge.ts';
import type { Level } from '../src/core/levels.ts';
import { getKana } from '../src/data/kana.ts';
import { childlike } from './childlike.ts';
import { seeded } from './helpers.ts';

/** 子どもらしい線(はらいの長短や曲がり、かたむき、大きさのちがい)での合格率 */
export const childRate = (level: Level, chars: string[], amount = 1, tries = 4) => {
  const rng = seeded(5);
  let ok = 0;
  let n = 0;
  for (const c of chars)
    getKana(c).strokes.map((x) => x.points).forEach((s, i, m) => {
      for (let k = 0; k < tries; k++, n++) if (judgeFree(childlike(s, rng, amount), m, i, level).ok) ok++;
    });
  return ok / n;
};
