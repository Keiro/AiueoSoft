import { expect, test } from '@playwright/test';
import { COURSES, type Script } from '../src/data/rows.ts';
import { press, saved, seed, swipe, write } from './helpers.ts';

// 途中でシールの画面が割り込まないよう、もらい済みにしておく
const stickers = ['free-10', ...COURSES.flatMap((c) => c.rows.flatMap((r) => [`${c.id}-${r.id}`, `${c.id}-${r.id}-gem`]))];
// 判定は機器によらないので、コースごとに WebKit か Chromium のどちらかで1回ずつ確かめる
const ENGINE: Record<Script, string> = { hira: 'webkit', kata: 'chromium', upper: 'webkit', lower: 'chromium', kanji: 'chromium' };

// すべての文字を、実際の画面で最後まで書く
for (const { id: script, rows } of COURSES)
  test.describe(script, () => {
    test.skip(({ browserName }) => browserName !== ENGINE[script], '別のブラウザーで確かめる');
    for (const [r, { chars }] of rows.entries())
      test(`${chars.join('')} を、なぞる・じぶんで の両方で書ける`, async ({ page }) => {
        await seed(page, { script, stickers });
        await page.goto('');
        await press(page, /えらんで/);
        await page.locator('.row').nth(r).click();
        for (const [i, c] of chars.entries()) {
          if (i > 0) await page.locator('.tabs button').nth(i).click();
          await press(page, 'なぞる');
          await write(page, 'trace', c, swipe);
          await press(page, 'じぶんで');
          await write(page, 'free', c, swipe);
        }
        const { kana, gems } = await saved(page);
        for (const c of chars) expect(kana[c], c).toMatchObject({ plays: 2, frees: 1, cleared: true, misses: [] });
        expect(gems).toBe(chars.length);
      });
  });
