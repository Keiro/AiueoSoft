export type Level = 'easy' | 'normal' | 'strict';

/** 「なぞる」: 線からの許容距離、始点の円、一度に探す先の長さ */
export const TRACE: Record<Level, { tolerance: number; start: number; window: number }> = {
  easy: { tolerance: 16, start: 18, window: 18 },
  normal: { tolerance: 12, start: 14, window: 14 },
  strict: { tolerance: 8, start: 10, window: 12 },
};

/** 「じぶんで」: 形のずれ(位置合わせ後の平均距離)、位置のずれ */
export const FREE: Record<Level, { shape: number; offset: number }> = {
  easy: { shape: 12, offset: 26 },
  normal: { shape: 9, offset: 20 },
  strict: { shape: 6.5, offset: 14 },
};
