import { expect, test } from '@playwright/test';
import { press, seed } from './helpers.ts';

// 大きさは自分で変えるので、mac の設定で1回だけ走らせる(playwright.config.ts)
const SIZES = [
  ['iPad 横', 1024, 698],
  ['iPad 縦', 768, 954],
  ['iPad Pro 横', 1366, 954],
  ['Android スマホ 縦', 360, 640],
  ['Android スマホ 横', 740, 340],
  ['Mac', 1440, 800],
] as const;

for (const [name, width, height] of SIZES) {
  test(`${name} (${width}x${height}) で、書く場所とボタンがはみ出さない`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await seed(page, { settings: { randomStep: 'trace' } });
    await page.goto('');
    const inside = async (selector: string) => {
      for (const el of await page.locator(selector).all()) {
        const b = (await el.boundingBox())!;
        const where = `${selector} ${JSON.stringify(b)}`;
        expect(b.x >= -1 && b.x + b.width <= width + 1, where).toBe(true);
        expect(b.y >= -1 && b.y + b.height <= height + 1, where).toBe(true);
      }
    };
    await inside('.mode, .sub, .seg, .hold, .gems');
    const chick = await page.locator('.home > .chick').boundingBox();
    for (const el of await page.locator('.mode, .sub').all()) {
      const b = (await el.boundingBox())!;
      const apart = !chick || chick.x + chick.width <= b.x + 4 || chick.y >= b.y + b.height - 4 || chick.y + chick.height <= b.y || chick.x >= b.x + b.width;
      expect(apart, `ひよこがボタンに重なる ${JSON.stringify([chick, b])}`).toBe(true);
    }
    await press(page, /えらんで/);
    if (width >= 1024) await inside('.row'); // 大きい画面では、10行が一度に見える
    await press(page, /^らぎょう/);
    await press(page, 'なぞる');
    const parts = '.pad, .bubble, .step, .buttons .big, .back, .tabs button';
    await inside(parts);
    const pad = (await page.locator('.pad').boundingBox())!;
    expect(Math.abs(pad.width - pad.height)).toBeLessThan(2);
    expect(pad.width).toBeGreaterThan(200);

    // 漢字は、読みのカードや、絵と読みの面、クイズが加わる
    await press(page, 'もどる');
    await press(page, 'かんじ');
    if (width >= 1024) await inside('.row, .to-quiz');
    await page.locator('.row').nth(5).click(); // 読みがいちばん長い「おおきさ」
    await inside('.panel, .panel button, .bubble, .step, .buttons .big');
    await press(page, 'なぞる');
    await inside(`${parts}, .info`);
    await press(page, 'よむ');
    await inside('.panel, .choice, .bubble, .step, .buttons .big');
    await page.goto('');
    await press(page, 'こもじ');
    await press(page, /えらんで/);
    await page.locator('.row').first().click();
    await press(page, 'なぞる');
    await inside(`${parts}, .info`);
  });
}
