export type Level = 'gentle' | 'easy' | 'normal' | 'strict';

export const LEVELS: readonly Level[] = ['gentle', 'easy', 'normal', 'strict'];

/** 「なぞる」: 線からの許容距離、始点の円、一度に探す先の長さ */
export const TRACE: Record<Level, { tolerance: number; start: number; window: number }> = {
  gentle: { tolerance: 20, start: 22, window: 20 },
  easy: { tolerance: 16, start: 18, window: 18 },
  normal: { tolerance: 12, start: 14, window: 14 },
  strict: { tolerance: 8, start: 10, window: 12 },
};

/**
 * 「じぶんで」: 形のずれ(大きさと位置を合わせたあとの平均)、位置のずれ、
 * 書き終わりの長短をどこまで許すか(長さに対する割合)、お手本に対する最低の長さ
 */
export const FREE: Record<Level, { shape: number; offset: number; tail: number; length: number }> = {
  gentle: { shape: 7.5, offset: 34, tail: 0.35, length: 0.55 },
  easy: { shape: 6, offset: 27, tail: 0.3, length: 0.6 },
  normal: { shape: 4.7, offset: 20, tail: 0.22, length: 0.65 },
  strict: { shape: 3.6, offset: 14, tail: 0.15, length: 0.7 },
};
