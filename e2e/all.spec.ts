import { expect, test } from '@playwright/test';
import { ROWS, rowChars, type Script } from '../src/data/rows.ts';
import { press, saved, seed, swipe, write } from './helpers.ts';

const stickers = ROWS.flatMap((r) => [`hira-${r.id}`, `kata-${r.id}`]);
// 判定は機器によらないので、ひらがなは WebKit、カタカナは Chromium で1回ずつ確かめる
const ENGINE: Record<Script, string> = { hira: 'webkit', kata: 'chromium' };

// 92文字すべてを、実際の画面で最後まで書く
for (const script of ['hira', 'kata'] as const)
  test.describe(script, () => {
    test.skip(({ browserName }) => browserName !== ENGINE[script], '別のブラウザーで確かめる');
    for (const row of ROWS)
      test(`${rowChars(row, script).join('')} を、なぞる・じぶんで の両方で書ける`, async ({ page }) => {
        const chars = rowChars(row, script);
        await seed(page, { script, stickers });
        await page.goto('');
        await press(page, /えらんで/);
        await page.locator('.row').nth(ROWS.indexOf(row)).click();
        for (const [i, c] of chars.entries()) {
          if (i > 0) await page.locator('.tabs button').nth(i).click();
          await press(page, 'なぞる');
          await write(page, 'trace', c, swipe);
          await press(page, 'じぶんで');
          await write(page, 'free', c, swipe);
        }
        const { kana } = await saved(page);
        for (const c of chars) expect(kana[c], c).toMatchObject({ plays: 2, cleared: true, misses: [] });
      });
  });
