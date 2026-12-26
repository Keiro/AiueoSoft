import { dist, flattenPath, resample, type Point } from '../core/geometry.ts';
import { isKana } from './rows.ts';
import { DIRECTION } from './talk.ts';
import strokesJson from './strokes.json' with { type: 'json' };

export interface Stroke {
  /** 表示用の SVG パス */
  d: string;
  /** 判定用。長さ 1 ごとに等間隔で並べた点 */
  points: Point[];
}

export interface Kana {
  char: string;
  strokes: Stroke[];
}

const source = strokesJson as Record<string, string[]>;
const cache = new Map<string, Kana>();

export const hasKana = (char: string) => Object.hasOwn(source, char);

/** 名前の練習に使える文字か(ひらがな・カタカナだけ) */
export const isNameChar = (char: string) => isKana(char) && hasKana(char);

export function getKana(char: string): Kana {
  let kana = cache.get(char);
  if (!kana) {
    if (!hasKana(char)) throw new Error(`データがない文字です: ${char}`);
    kana = {
      char,
      strokes: source[char]!.map((d) => ({ d, points: resample(flattenPath(d)) })),
    };
    cache.set(char, kana);
  }
  return kana;
}

/** 「うえから したへ」のような、書きはじめの向きの案内 */
export function directionHint(points: readonly Point[]): string {
  const start = points[0]!;
  const end = points[points.length - 1]!;
  const length = points.length - 1;
  if (length < 8) return DIRECTION.dot; // i の点
  if (length > 60 && length > 1.9 * dist(start, end)) return DIRECTION.round;
  // ほぼまっすぐな画は終点、曲がる画は書きはじめの向きを案内する
  const gentle = length < 1.15 * dist(start, end);
  const ahead = gentle ? end : points[Math.min(length, Math.max(10, Math.round(length * 0.4)))]!;
  const angle = (Math.atan2(ahead[1] - start[1], ahead[0] - start[0]) * 180) / Math.PI;
  if (Math.abs(angle) <= 28) return DIRECTION.right;
  if (Math.abs(angle) >= 152) return DIRECTION.left;
  if (angle < 0) return DIRECTION.up;
  if (angle > 65 && angle < 115) return DIRECTION.down;
  return DIRECTION.slant;
}
