import { expect, test } from 'vitest';
import { childRate } from './childRate.ts';

test('最後のはらいが苦手でも合格する(以前は半分ほど落ちていた字)', () => {
  for (const c of 'あおのぬめねゆひむそ') {
    for (const level of ['gentle', 'easy'] as const) expect(childRate(level, [c], 1, 40), `${level} ${c}`).toBeGreaterThanOrEqual(0.9);
  }
});
