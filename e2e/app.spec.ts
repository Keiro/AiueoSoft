import { expect, test } from '@playwright/test';
import { drag, press, saved, seed, strokesOf, swipe, write } from './helpers.ts';

test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => {
    throw e;
  });
});

test('わ行を選んで全部なぞると、星とシールがもらえて、開き直しても残る', async ({ page }) => {
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^わぎょう/);
  await expect(page.locator('.pad')).toHaveClass(/demoing/); // はじめはお手本が動く
  for (const [i, c] of ['わ', 'を', 'ん'].entries()) {
    await press(page, 'なぞる');
    await write(page, 'trace', c);
    if (i < 2) await press(page, 'つぎの もじ');
  }
  await press(page, 'やったー！');
  await press(page, 'できた！');
  await expect(page.getByRole('heading', { name: 'できたね！' })).toBeVisible();
  await expect(page.locator('.star.on')).toHaveCount(3);

  await page.reload();
  await press(page, /えらんで/);
  await expect(page.locator('.star.on')).toHaveCount(3);
  await press(page, 'もどる');
  await press(page, /シールちょう/);
  await expect(page.locator('.slot.got')).toHaveCount(1);
});

test('急いで次を押しても、もらったシールは必ず見せる', async ({ page }) => {
  await seed(page, { kana: { や: { cleared: true, plays: 1 }, ゆ: { cleared: true, plays: 1 } } });
  await page.clock.install();
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^やぎょう/);
  await page.getByRole('button', { name: 'よ', exact: true }).click();
  await press(page, 'なぞる');
  await page.clock.pauseAt(Date.now() + 60_000); // 時間を止め、シールが自動で出る前に押す
  await write(page, 'trace', 'よ');
  await press(page, 'できた！');
  await expect(page.getByRole('dialog')).toContainText('シールを もらったよ');
  await press(page, 'やったー！');
  await press(page, 'できた！');
  await expect(page.getByRole('heading', { name: 'できたね！' })).toBeVisible();
});

test('ランダムは、選んだ行のカタカナだけが5問出る', async ({ page }) => {
  // シールの画面が割り込まないよう、もらい済みにしておく
  await seed(page, { script: 'kata', stickers: ['kata-ya', 'kata-wa'] });
  await page.goto('');
  await press(page, /ランダムで/);
  await press(page, 'ぜんぶ');
  await expect(page.getByRole('button', { name: 'はじめる' })).toBeDisabled();
  await page.locator('.chip').nth(7).click(); // ヤ行
  await page.locator('.chip').nth(9).click(); // ワ行
  await press(page, 'はじめる');
  const seen: string[] = [];
  for (let i = 0; i < 5; i++) {
    seen.push(await write(page, 'trace'));
    await press(page, i < 4 ? 'つぎの もじ' : 'できた！');
  }
  expect(new Set(seen).size).toBe(5);
  for (const c of seen) expect('ヤユヨワヲン').toContain(c);
  await expect(page.getByRole('heading', { name: 'できたね！' })).toBeVisible();
});

test('じぶんで書く。逆向きと順番ちがいは理由を伝える', async ({ page }) => {
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^かぎょう/);
  await press(page, 'じぶんで');
  const [first, second] = strokesOf('か');
  await drag(page, second!);
  await expect(page.locator('.bubble')).toHaveText('さきに こっちだよ');
  await drag(page, [...first!].reverse());
  await expect(page.locator('.bubble')).toHaveText('はんたいむき だよ');
  await write(page, 'free', 'か');
  expect((await saved(page)).kana['か']).toMatchObject({ plays: 1, cleared: true, misses: [2] });
});

test('なぞりで3回つまずくと、その画のお手本が動く。つまずいた文字は、にがてに出る', async ({ page }) => {
  await page.goto('');
  await press(page, /にがて/);
  await expect(page.locator('.bubble')).toContainText('いまは ないよ');
  await press(page, 'もどる');
  await press(page, /えらんで/);
  await press(page, /^かぎょう/);
  await page.getByRole('button', { name: 'く', exact: true }).click();
  await press(page, 'なぞる');
  const back = [...strokesOf('く')[0]!].reverse();
  for (let i = 0; i < 3; i++) await drag(page, back);
  await expect(page.locator('.bubble')).toHaveText('はんたいむき だよ');
  await expect(page.locator('.demo-ink')).toHaveCount(1);
  await expect(page.locator('.demo-ink')).toHaveCount(0);
  await write(page, 'trace', 'く');
  await press(page, 'もどる');
  await press(page, 'もどる');
  await press(page, /にがて/);
  await expect(page.locator('.pad')).toHaveAttribute('data-char', 'く');
});

test('お手本は最後まで動くと、なぞるに進む', async ({ page }) => {
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^さぎょう/);
  await page.getByRole('button', { name: 'し', exact: true }).click();
  await expect(page.getByRole('button', { name: 'みる', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'なぞる' })).toHaveAttribute('aria-pressed', 'true', { timeout: 8000 });
  await write(page, 'trace', 'し');
});

test('おうちのひとの画面は長押しで開き、名前を入れると練習できる', async ({ page }) => {
  await page.goto('');
  await press(page, /なまえを/);
  await expect(page.locator('.bubble')).toContainText('おうちの ひとに');
  await press(page, 'もどる');
  const hold = page.locator('.hold');
  await hold.click(); // 短く押しただけでは開かない
  await expect(page.locator('.home')).toBeVisible();
  const box = (await hold.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(page.getByRole('heading', { name: 'おうちのひと' })).toBeVisible({ timeout: 5000 });
  await page.mouse.up();
  const input = page.getByLabel(/お子さんの名前/);
  await input.fill('花子');
  await expect(page.locator('small.warn')).toContainText('花子');
  await input.fill('ガく ょ');
  await press(page, 'しっかり');
  expect(await saved(page)).toMatchObject({ name: 'ガく ょ', settings: { level: 'strict' } });
  await press(page, 'もどる');
  await press(page, /なまえを/);
  for (const [i, c] of ['ガ', 'く', 'ょ'].entries()) {
    await press(page, 'なぞる');
    await write(page, 'trace', c);
    await press(page, i < 2 ? 'つぎの もじ' : 'できた！');
  }
  await expect(page.getByRole('heading', { name: 'できたね！' })).toBeVisible();
});

test('端末の「戻る」では、1つ前の画面に戻る', async ({ page }) => {
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^あぎょう/);
  await page.goBack();
  await expect(page.locator('.rows')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.home')).toBeVisible();
});

test('一度開けば、通信なしでも起動する', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright の WebKit では通信断を再現できないため、実機で確認する');
  await page.goto('');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: /えらんで/ })).toBeVisible();
  expect(await page.evaluate(() => document.fonts.load('20px Rounded', 'あ').then((f) => f.length))).toBe(1);
});

test('指で書いている間に手のひらが触れても、線は乱れない', async ({ page, browserName, isMobile }) => {
  test.skip(browserName !== 'chromium' || !isMobile, '複数の指の操作は Chromium でだけ再現できる');
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^なぎょう/);
  await page.getByRole('button', { name: 'の', exact: true }).click();
  await press(page, 'なぞる');
  const cdp = await page.context().newCDPSession(page);
  const box = (await page.locator('.pad-svg').boundingBox())!;
  const finger = (p: readonly [number, number]) => ({ id: 1, x: box.x + (p[0] / 109) * box.width, y: box.y + (p[1] / 109) * box.height });
  const palm = { id: 2, x: box.x + box.width * 0.9, y: box.y + box.height * 0.9 };
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: touchPoints as never });
  const points = strokesOf('の')[0]!;
  await send('touchStart', [finger(points[0]!)]);
  for (const [i, p] of points.slice(1).entries()) {
    if (i === 3) await send('touchStart', [finger(p), palm]);
    await send('touchMove', i >= 3 ? [finger(p), palm] : [finger(p)]);
  }
  await send('touchEnd', []);
  await expect(page.locator('.pad')).toHaveAttribute('data-finished', '1');
  expect((await saved(page)).kana['の']).toMatchObject({ plays: 1, misses: [] });
});

test('じぶんで書くと、宝石と、なぞったときとは別の特別なシールがもらえる', async ({ page }) => {
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^やぎょう/);
  for (const [i, c] of ['や', 'ゆ', 'よ'].entries()) {
    await press(page, 'じぶんで');
    await write(page, 'free', c, swipe);
    await expect(page.locator('.gem-pop')).toBeVisible();
    await expect(page.locator('.chick.crowned')).toBeVisible();
    if (i < 2) await press(page, 'つぎの もじ');
  }
  // いつものシールと特別なシールを、1枚ずつ見せる
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('やぎ');
  await press(page, 'やったー！');
  await expect(dialog).toContainText('とくべつな シールを もらったよ');
  await expect(dialog).toContainText('すみれの プリンセス');
  await press(page, 'やったー！');
  await expect(dialog).toHaveCount(0);
  await press(page, 'できた！');
  await expect(page.locator('.written .gem')).toHaveCount(3);
  await press(page, 'おわる');
  await expect(page.locator('.gems')).toHaveText('3');
  await press(page, /シールちょう/);
  await expect(page.locator('.special .slot.got')).toHaveCount(1);
  await expect(page.locator('.slot.got')).toHaveCount(2);
});

test('じぶんでの途中で指を離しても、続きから書ける', async ({ page }) => {
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^なぎょう/);
  await page.getByRole('button', { name: 'の', exact: true }).click();
  await press(page, 'じぶんで');
  const points = strokesOf('の')[0]!;
  const half = Math.round(points.length / 2);
  await drag(page, points.slice(0, half));
  await expect(page.locator('.bubble')).toHaveText('つづきを かいてね');
  await drag(page, points.slice(half));
  await expect(page.locator('.pad')).toHaveAttribute('data-finished', '1');
  expect((await saved(page)).kana['の']).toMatchObject({ frees: 1, misses: [] });
});

test('小文字の i の点は、触れるだけで書ける', async ({ page }) => {
  await seed(page, { script: 'lower' });
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^f〜j/);
  await page.getByRole('button', { name: 'i', exact: true }).click();
  const [line, dot] = strokesOf('i');
  for (const step of ['なぞる', 'じぶんで']) {
    await press(page, step);
    await drag(page, line!);
    await expect(page.locator('.pad')).toHaveAttribute('data-stroke', '1');
    await drag(page, [dot![0]!]);
    await expect(page.locator('.pad')).toHaveAttribute('data-finished', '1');
  }
  expect((await saved(page)).kana.i).toMatchObject({ plays: 2, frees: 1, misses: [] });
});

test('漢字は、絵と読みを見て、書いて、読みを選ぶ', async ({ page }) => {
  await seed(page, { script: 'kanji' });
  await page.goto('');
  await press(page, /えらんで/);
  await page.locator('.row').nth(3).click();
  const panel = page.locator('.panel');
  await expect(panel).toContainText('のぼり');
  await expect(panel.locator('rt').first()).toHaveText('やま');
  await press(page, 'かきかたを みる');
  await expect(page.locator('.pad')).toHaveClass(/demoing/);
  await press(page, 'なぞる');
  await expect(page.locator('.info')).toBeVisible();
  await write(page, 'trace', '山');
  await press(page, 'よんでみる');
  await expect(page.locator('.info')).toBeHidden(); // 答えが見えないようにする
  await page.locator('.choice:not([aria-label="やま"])').first().click();
  await expect(page.locator('.bubble')).toContainText('もういちど えらんでね');
  await press(page, 'やま');
  await expect(page.locator('.bubble')).toContainText('せいかい！');
  expect((await saved(page)).kana['山'].reads).toBe(0); // まちがえたあとの正解は、数えない
  await press(page, 'つぎの もじ');
  await press(page, 'よむ');
  await press(page, 'かわ');
  const data = await saved(page);
  expect(data.kana['川'].reads).toBe(1);
  expect(data.gems).toBe(1);
});

test('よみかた クイズは、読みを聞いて漢字を選ぶ', async ({ page }) => {
  await seed(page, { script: 'kanji' });
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, 'ようびの よみかた クイズ');
  const yomi: Record<string, string> = { ひ: '日火', つき: '月', みず: '水', き: '木', きん: '金', つち: '土' };
  for (let i = 0; i < 7; i++) {
    const answers = [...yomi[(await page.locator('.listen span').textContent())!]!];
    // 「ひ」と読む日と火は、同時に選択肢に出ない
    const right = page.locator(answers.map((c) => `.choice[aria-label="${c}"]`).join(','));
    await expect(right).toHaveCount(1);
    await right.click();
    await press(page, i < 6 ? 'つぎの もんだい' : 'できた！');
  }
  await expect(page.locator('.written .gem')).toHaveCount(7);
  expect((await saved(page)).gems).toBe(7);
});

test('前の版の記録とシールは、そのまま残る', async ({ page }) => {
  await seed(page, { kana: { あ: { plays: 3, cleared: true, misses: [], lastPlayed: '' } }, stickers: ['hira-ka', 'kata-a'] });
  await page.goto('');
  await expect(page.locator('.gems')).toHaveText('0');
  await press(page, /えらんで/);
  await expect(page.locator('.star.on')).toHaveCount(1);
  await press(page, 'もどる');
  await press(page, /シールちょう/);
  await expect(page.locator('.count')).toHaveText('2 / 76');
  await expect(page.locator('.slot.got')).toHaveCount(1);
  await press(page, 'カタカナ');
  await expect(page.locator('.slot.got')).toHaveCount(1);
});
