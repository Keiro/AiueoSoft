import { expect, test } from '@playwright/test';
import { LINES } from '../src/ui/party.ts';
import { press, seed, swipe, traced, write } from './helpers.ts';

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
    await seed(page, { kana: traced('ら大'), settings: { randomStep: 'trace' } });
    await page.goto('');
    const inside = async (selector: string) => {
      for (const el of await page.locator(selector).all()) {
        const b = (await el.boundingBox())!;
        const where = `${selector} ${JSON.stringify(b)}`;
        expect(b.x >= -1 && b.x + b.width <= width + 1, where).toBe(true);
        expect(b.y >= -1 && b.y + b.height <= height + 1, where).toBe(true);
      }
    };
    /** 吹き出しがほかの部品にかぶるか、ボタンを画面の外に押し出してしまう言葉 */
    const clash = (lines: [string, string][]) =>
      page.evaluate((all) => {
        const bubble = document.querySelector('.bubble')!;
        const others = [...document.querySelectorAll('.stage, .step, .tabs button, .back')];
        return all.filter((pair) => {
          bubble.replaceChildren(...pair.map((t) => Object.assign(document.createElement('span'), { textContent: t })));
          const a = bubble.getBoundingClientRect();
          if ([...document.querySelectorAll('.buttons .big')].some((o) => o.getBoundingClientRect().bottom > innerHeight + 1)) return true;
          return others.some((o) => {
            const b = o.getBoundingClientRect();
            return a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
          });
        });
      }, lines);
    await inside('.mode, .sub, .seg, .hold');
    // 「あいうえお」の札は正方形(Safari では、中の字の高さしだいで縦に伸びることがある)
    for (const el of await page.locator('.home h1 span').all()) {
      const b = (await el.boundingBox())!;
      expect(Math.abs(b.width - b.height), JSON.stringify(b)).toBeLessThan(1);
    }
    const chick = await page.locator('.home > .chick').boundingBox();
    for (const el of await page.locator('.mode, .sub').all()) {
      const b = (await el.boundingBox())!;
      const apart = !chick || chick.x + chick.width <= b.x + 4 || chick.y >= b.y + b.height - 4 || chick.y + chick.height <= b.y || chick.x >= b.x + b.width;
      expect(apart, `ひよこがボタンに重なる ${JSON.stringify([chick, b])}`).toBe(true);
    }
    await press(page, /えらんで/);
    if (width >= 1024) await inside('.row'); // 大きい画面では、濁点の行まで15行が一度に見える
    await press(page, /^らぎょう/);
    await press(page, 'なぞる');
    const parts = '.pad, .bubble, .step, .buttons .big, .back, .tabs button';
    await inside(parts);
    const pad = (await page.locator('.pad').boundingBox())!;
    expect(Math.abs(pad.width - pad.height)).toBeLessThan(2);
    expect(pad.width).toBeGreaterThan(200);

    // 「じぶんで」のお祝いと励ましは言葉が長い。どの言葉でも、吹き出しがほかの部品にかぶらない
    await press(page, 'じぶんで');
    await swipe(page, [[20, 20], [30, 60], [60, 90]]);
    expect(await clash(LINES)).toEqual([]);
    await press(page, 'もういちど');
    await write(page, 'free', 'ら', swipe);
    await expect(page.locator('.party')).toBeVisible();
    expect(await clash(LINES)).toEqual([]);
    await inside(parts);

    // 漢字は、読みのカードや、絵と読みの面、クイズが加わる
    await press(page, 'もどる');
    await press(page, 'かんじ');
    if (width >= 1024) await inside('.row, .to-quiz');
    await page.locator('.row').nth(5).click(); // 読みがいちばん長い「おおきさ」
    await inside('.panel, .panel button, .bubble, .step, .buttons .big');
    await press(page, 'なぞる');
    await inside(`${parts}, .info`);
    await press(page, 'じぶんで');
    expect(await clash(LINES)).toEqual([]);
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
