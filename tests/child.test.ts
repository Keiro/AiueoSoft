import { expect, test } from 'vitest';
import { childRate } from './childRate.ts';
import { everyChar } from './helpers.ts';

test('子どもらしい線でも合格する。きびしいレベルほど合格しにくい', () => {
  const rates = (['gentle', 'easy', 'normal', 'strict'] as const).map((l) => childRate(l, everyChar));
  const table = rates.map((r) => r.toFixed(3)).join(' ');
  expect(rates[0], table).toBeGreaterThan(0.99);
  expect(rates[1], table).toBeGreaterThan(0.985);
  expect(rates[2], table).toBeGreaterThan(0.96);
  expect(rates[3], table).toBeLessThan(rates[2]!);
  expect(childRate('gentle', everyChar, 1.4)).toBeGreaterThan(childRate('easy', everyChar, 1.4));
}, 60_000);
