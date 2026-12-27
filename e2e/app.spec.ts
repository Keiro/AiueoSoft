import { expect, test, type Page } from '@playwright/test';
import { drag, listen, press, saved, seed, strokesOf, swipe, traced, write } from './helpers.ts';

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
    if (i < 2) await page.locator('.tabs button').nth(i + 1).click();
  }
  await press(page, 'やったー！');
  await press(page, 'つぎに すすむ'); // じぶんで
  await press(page, 'つぎに すすむ'); // さいごの文字なので、できたね画面へ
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
  await press(page, 'つぎに すすむ');
  await expect(page.getByRole('dialog')).toContainText('ぜんぶ なぞれたね！');
  await press(page, 'やったー！');
  await press(page, 'つぎに すすむ'); // じぶんで
  await expect(page.locator('.pad')).toHaveAttribute('data-step', 'free');
  await press(page, 'つぎに すすむ');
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
    await press(page, 'つぎに すすむ'); // ランダムは、おうちの人が決めた「なぞる」だけで次へ
  }
  expect(new Set(seen).size).toBe(5);
  for (const c of seen) expect('ヤユヨワヲン').toContain(c);
  await expect(page.getByRole('heading', { name: 'できたね！' })).toBeVisible();
});

test('じぶんで書く。逆向きと順番ちがいは理由を伝える', async ({ page }) => {
  await seed(page, { kana: traced('か') });
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^かぎょう/);
  await press(page, 'じぶんで');
  const [first, second] = strokesOf('か');
  await drag(page, second!);
  await expect(page.locator('.bubble')).toContainText('さきに こっちだよ');
  await expect(page.locator('.chick.cheer')).toBeVisible(); // ひよこが応援する
  await drag(page, [...first!].reverse());
  await expect(page.locator('.bubble')).toContainText('むきを かえて みよう');
  await write(page, 'free', 'か');
  await expect(page.locator('.shout')).toHaveText('できたー！');
  await expect(page.locator('.bubble')).toContainText(/あきらめなくて|がんば/);
  expect((await saved(page)).kana['か']).toMatchObject({ plays: 2, cleared: true, misses: [2] });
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
  await expect(page.locator('small.warn').first()).toContainText('花子');
  await input.fill('ガく ょ');
  await press(page, 'しっかり');
  expect(await saved(page)).toMatchObject({ name: 'ガく ょ', settings: { level: 'strict' } });
  await press(page, 'もどる');
  await press(page, /なまえを/);
  for (const c of ['ガ', 'く', 'ょ']) {
    await expect(page.locator('.pad')).toHaveAttribute('data-char', c);
    await press(page, 'つぎに すすむ'); // みる → なぞる
    await write(page, 'trace', c);
    await press(page, 'つぎに すすむ'); // → じぶんで
    await write(page, 'free', c);
    await press(page, 'つぎに すすむ'); // → 次の文字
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

test('一度開けば、通信なしでも起動し、声も出る', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright の WebKit では通信断を再現できないため、実機で確認する');
  const heard = await listen(page);
  await page.goto('');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: /えらんで/ })).toBeVisible();
  expect(await page.evaluate(() => document.fonts.load('20px Rounded', 'あ').then((f) => f.length))).toBe(1);
  await press(page, 'シールちょう');
  await says(heard, 'シールちょう');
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
  const dialog = page.getByRole('dialog');
  for (const [i, c] of ['や', 'ゆ', 'よ'].entries()) {
    await press(page, 'なぞる');
    await write(page, 'trace', c, swipe);
    if (i === 2) {
      // なぞりだけで行がそろうと、いつものシール
      await expect(dialog).toContainText('やぎ');
      await press(page, 'やったー！');
    }
    await press(page, 'じぶんで');
    await write(page, 'free', c, swipe);
    await expect(page.locator('.party .shout')).toBeVisible();
    await expect(page.locator('.party .gem')).toHaveCount(1);
    await expect(page.locator('.party .friends .chick')).toHaveCount(4);
    await expect(page.locator('.bubble span')).toHaveCount(2);
    await expect(page.locator('.bubble')).not.toContainText(/シール|あと/);
    await expect(page.locator('aside .chick.crowned')).toBeVisible();
    if (i < 2) await press(page, 'つぎに すすむ');
  }
  await expect(dialog).toContainText('ぜんぶ じぶんで かけたね！');
  await expect(dialog).toContainText('すみれの プリンセス');
  await press(page, 'やったー！');
  await expect(dialog).toHaveCount(0);
  await press(page, 'つぎに すすむ');
  await expect(page.locator('.written .gem')).toHaveCount(3);
  await press(page, 'おわる');
  expect((await saved(page)).gems).toBe(3);
  await press(page, /シールちょう/);
  await expect(page.locator('.special .slot.got')).toHaveCount(1);
  await expect(page.locator('.slot.got')).toHaveCount(2);
});

test('じぶんでの途中で指を離しても、続きから書ける', async ({ page }) => {
  await seed(page, { kana: traced('の') });
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^なぎょう/);
  await page.getByRole('button', { name: 'の', exact: true }).click();
  await press(page, 'じぶんで');
  const points = strokesOf('の')[0]!;
  const half = Math.round(points.length / 2);
  await drag(page, points.slice(0, half));
  await expect(page.locator('.bubble')).toContainText('つづきを かいてね');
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
  await press(page, 'つぎに すすむ');
  await expect(page.locator('.pad')).toHaveClass(/demoing/);
  await press(page, 'なぞる');
  await expect(page.locator('.info')).toBeVisible();
  await write(page, 'trace', '山');
  await press(page, 'つぎに すすむ'); // じぶんで
  await expect(page.locator('.pad')).toHaveAttribute('data-step', 'free');
  await press(page, 'つぎに すすむ'); // よむ
  await expect(page.locator('.info')).toBeHidden(); // 答えが見えないようにする
  await page.locator('.choice:not([aria-label="やま"])').first().click();
  await expect(page.locator('.bubble')).toContainText('もういちど えらんでね');
  await press(page, 'やま');
  await expect(page.locator('.bubble')).toContainText('せいかい！');
  expect((await saved(page)).kana['山'].reads).toBe(0); // まちがえたあとの正解は、数えない
  await press(page, 'つぎに すすむ');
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
    await press(page, 'つぎに すすむ');
  }
  await expect(page.locator('.written .gem')).toHaveCount(7);
  expect((await saved(page)).gems).toBe(7);
});

test('前の版の記録とシールは、そのまま残る', async ({ page }) => {
  await seed(page, { kana: { あ: { plays: 3, cleared: true, misses: [], lastPlayed: '' } }, stickers: ['hira-ka', 'kata-a'] });
  await page.goto('');
  await press(page, /えらんで/);
  await expect(page.locator('.star.on')).toHaveCount(1);
  await press(page, 'もどる');
  await press(page, /シールちょう/);
  await expect(page.locator('.count')).toHaveText('2 / 106');
  await expect(page.locator('.slot.got')).toHaveCount(1);
  await press(page, 'カタカナ');
  await expect(page.locator('.slot.got')).toHaveCount(1);
});

test('大きなボタンは、どの段階でも同じ2つ。「つぎに すすむ」で、みる→なぞる→じぶんで→次の文字と進む', async ({ page }) => {
  await seed(page, { kana: traced('ゆよ'), stickers: ['hira-ya'] });
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^やぎょう/);
  const pressed = page.locator('.step[aria-pressed="true"]');
  const same = async () => expect(await page.locator('.buttons button').allTextContents()).toEqual(['つぎに すすむ', 'もういちど']);
  for (const [i, c] of ['や', 'ゆ', 'よ'].entries()) {
    await expect(page.locator('.pad')).toHaveAttribute('data-char', c);
    for (const name of ['みる', 'なぞる', 'じぶんで']) {
      await expect(pressed).toHaveText(name);
      await same();
      if (i === 0 && name !== 'みる') {
        await expect(page.locator('.buttons .next')).toHaveCount(0);
        await write(page, name === 'なぞる' ? 'trace' : 'free', c, swipe);
        await expect(page.locator('.buttons .next')).toHaveText('つぎに すすむ'); // 書けたら光る
        await same();
        await press(page, 'もういちど');
        await expect(pressed).toHaveText(name);
        await expect(page.locator('.pad')).toHaveAttribute('data-stroke', '0');
        await same();
      }
      await press(page, 'つぎに すすむ');
    }
  }
  await expect(page.getByRole('heading', { name: 'できたね！' })).toBeVisible();
});

test('じぶんでで3回つまずくと、うすい線とお手本で手伝い、最後まで書けるようにする', async ({ page }) => {
  await seed(page, { kana: traced('ま') });
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^まぎょう/);
  await press(page, 'じぶんで');
  const [first, ...rest] = strokesOf('ま');
  const wrong = [...first!].reverse();
  await swipe(page, wrong);
  await expect(page.locator('.bubble')).not.toContainText('さっきより'); // 1回目では、比べる前の回がない
  await expect(page.locator('.pad .guide path')).toHaveCount(0);
  await swipe(page, wrong);
  await swipe(page, wrong);
  await expect(page.locator('.bubble')).toContainText('ひよこも てつだうよ！');
  await expect(page.locator('.pad .guide path')).toHaveCount(1);
  await expect(page.locator('.demo-ink')).toHaveCount(1);
  await swipe(page, first!);
  await expect(page.locator('.pad')).toHaveAttribute('data-stroke', '1');
  await expect(page.locator('.pad .guide path')).toHaveCount(0); // 次の画では、線を消す
  for (const s of rest) await swipe(page, s);
  await expect(page.locator('.shout')).toHaveText('できたー！');
  expect((await saved(page)).kana['ま']).toMatchObject({ frees: 1, cleared: true });
});

/** 「じぶんで」で書けている記録 */
const mastered = (chars: string, frees = 1) => Object.fromEntries([...chars].map((c) => [c, { plays: frees, cleared: true, frees, reads: 0, misses: [], lastPlayed: '' }]));

test('じぶんで書ける文字が10になると、ごほうびシールをもらえて、シールちょうに残る。同じ文字では増えない', async ({ page }) => {
  await seed(page, { kana: { ...mastered('あいうえおかきくけ', 5), ...traced('パ') }, script: 'kata' });
  await page.goto('');
  await press(page, 'シールちょう');
  await expect(page.locator('.known')).toHaveText('じぶんで かけた もじ 9もじ');
  await expect(page.locator('.milestones .slot.got')).toHaveCount(0);
  await press(page, 'もどる');
  await press(page, /えらんで/);
  await press(page, /^パぎょう/);
  await press(page, 'じぶんで');
  await write(page, 'free', 'パ', swipe);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('じぶんで 10もじ かけるように なったね！');
  await expect(dialog).toContainText('はなの ようせい');
  await press(page, 'やったー！');
  // もう一度書いても、数は増えず、宝石も出ない
  await press(page, 'もういちど');
  await write(page, 'free', 'パ', swipe);
  await expect(page.locator('.party .shout')).toBeVisible();
  await expect(page.locator('.party .gem')).toHaveCount(0);
  expect((await saved(page)).gems).toBe(1);
  await press(page, 'もどる');
  await press(page, 'もどる');
  await press(page, /シールちょう/);
  await expect(page.locator('.milestones .slot.got')).toHaveCount(1);
  await expect(page.locator('.known')).toHaveText('じぶんで かけた もじ 10もじ');
  await expect(page.locator('.book')).not.toContainText(/あと|かい！/);
});

test('濁点や丸のある文字を、行を選んで書ける', async ({ page }) => {
  await seed(page, { kana: traced('ぱ') });
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^ぱぎょう/);
  await press(page, 'じぶんで');
  const strokes = strokesOf('ぱ');
  for (const s of strokes.slice(0, -1)) await swipe(page, s);
  // 丸は、下から反対まわりに書いてもよい
  const ring = strokes.at(-1)!.slice(0, -1);
  const half = Math.floor(ring.length / 2);
  const other = [...ring.slice(half), ...ring.slice(0, half + 1)].reverse();
  await swipe(page, other);
  await expect(page.locator('.pad')).toHaveAttribute('data-finished', '1');
});

test('「じぶんで」は、その文字を「なぞる」で書けるまで選べない', async ({ page }) => {
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^やぎょう/);
  const free = page.locator('.step.free');
  const pressed = page.locator('.step[aria-pressed="true"]');
  await expect(free).toHaveAttribute('aria-disabled', 'true');
  await expect(free.locator('.lock')).toBeVisible();
  await free.click({ force: true }); // 「みる」から直接は進めない
  await expect(page.locator('.bubble')).toContainText('まずは なぞって みよう！');
  await expect(pressed).toHaveText('みる');
  await press(page, 'つぎに すすむ');
  await expect(pressed).toHaveText('なぞる');
  await press(page, 'つぎに すすむ'); // まだ書けていないので、進まない
  await expect(page.locator('.bubble')).toContainText('まずは なぞって みよう！');
  await expect(pressed).toHaveText('なぞる');
  await write(page, 'trace', 'や', swipe);
  await expect(page.locator('.bubble')).toContainText('じぶんでも できるよ！');
  await expect(free).toHaveAttribute('aria-disabled', 'false');
  await expect(free.locator('.gem')).toBeVisible();
  await press(page, 'つぎに すすむ');
  await expect(pressed).toHaveText('じぶんで');
  // となりの文字は、まだ選べない。や は、開き直しても選べる
  await page.getByRole('button', { name: 'ゆ', exact: true }).click();
  await expect(free).toHaveAttribute('aria-disabled', 'true');
  await page.reload();
  await press(page, /えらんで/);
  await press(page, /^やぎょう/);
  await free.click();
  await expect(pressed).toHaveText('じぶんで');
});

test('ランダムを「じぶんで」にしても、まだ書けていない文字は「なぞる」から始まる', async ({ page }) => {
  await seed(page, { kana: traced('や'), stickers: ['hira-ya', 'hira-ya-gem'], randomRows: { hira: ['ya'] }, settings: { randomStep: 'free' } });
  await page.goto('');
  await press(page, /ランダムで/);
  await press(page, 'はじめる');
  const pad = page.locator('.pad');
  const done = new Set(['や']);
  for (let i = 0; i < 5; i++) {
    const char = (await pad.getAttribute('data-char'))!;
    if (!done.has(char)) {
      await write(page, 'trace', char, swipe);
      await press(page, 'つぎに すすむ');
      done.add(char);
    }
    await write(page, 'free', char, swipe);
    await press(page, 'つぎに すすむ');
  }
  await expect(page.getByRole('heading', { name: 'できたね！' })).toBeVisible();
  expect(done.size).toBe(3);
});

/** 鳴った声がそろうまで待って、順番も確かめる */
const says = (heard: () => Promise<string[]>, ...lines: string[]) => {
  const all: string[] = [];
  return expect.poll(async () => (all.push(...(await heard())), all), { timeout: 6000 }).toEqual(lines);
};

test('ひよこが、画面の案内・文字の読み・書きかたのコツ・ほめ言葉・シールの名前を話す', async ({ page }) => {
  const heard = await listen(page);
  await seed(page, { kana: mastered('あいうえおかきくけ') });
  await page.goto('');
  await press(page, 'カタカナ');
  await says(heard, 'カタカナ');
  await press(page, 'ひらがな');
  await says(heard, 'ひらがな');
  await press(page, /えらんで/);
  await says(heard, 'どの ぎょうに する？');
  await press(page, /^やぎょう/);
  await says(heard, 'ヤ', 'よく みててね'); // 文字の読みが先
  await press(page, 'なぞる');
  await says(heard, '1かくめ だよ', 'ぐるっと かこう');
  await page.locator('.step.free').click({ force: true });
  await says(heard, 'まずは なぞって みよう！', 'かけたら じぶんで だよ');
  await drag(page, [...strokesOf('や')[0]!].reverse());
  await expect(page.locator('.bubble')).toContainText('はんたいむき だよ');
  await expect.poll(async () => (await heard()).at(-1), { timeout: 6000 }).toBe('はんたいむき だよ');
  await write(page, 'trace', 'や', swipe);
  await page.waitForTimeout(1500);
  const praise = await page.locator('.bubble span').first().textContent();
  expect((await heard()).slice(-3)).toEqual(['ヤ', praise, 'じぶんでも できるよ！']);
  await press(page, 'つぎに すすむ');
  await says(heard, '1かくめ だよ', 'じぶんで かいてみよう');
  await write(page, 'free', 'や', swipe);
  const shout = (await page.locator('.shout').textContent())!.replaceAll('\u00a0', ' ');
  await expect(page.getByRole('dialog')).toContainText('はなの ようせい');
  await page.waitForTimeout(700);
  // シールがあるときは、ほめ言葉を短く切りあげてから見せる
  expect((await heard()).slice(-4)).toEqual(['ヤ', shout, 'じぶんで 10もじ かけるように なったね！', 'はなの ようせい']);
});

test('読みあげをオフにすると、どの画面でも話さない', async ({ page }) => {
  const heard = await listen(page);
  await seed(page, { settings: { voice: false } });
  await page.goto('');
  await press(page, /えらんで/);
  await press(page, /^やぎょう/);
  await press(page, 'なぞる');
  await write(page, 'trace', 'や', swipe);
  await page.waitForTimeout(1500);
  expect(await heard()).toEqual([]);
});

test('英字とことばは、英語の声で読む', async ({ page }) => {
  const heard = await listen(page);
  await seed(page, { script: 'lower' });
  await page.goto('');
  await press(page, /えらんで/);
  await says(heard, 'どれに する？');
  await press(page, /^a〜e/);
  await says(heard, 'A.', 'apple', 'よく みててね');
  await page.locator('.info').click();
  await says(heard, 'A.', 'apple');
});

test('漢字は、読みとことばを読む。クイズでは、選ぶ前に答えを言わない', async ({ page }) => {
  const heard = await listen(page);
  await seed(page, { script: 'kanji' });
  await page.goto('');
  await press(page, /えらんで/);
  await says(heard, 'どれに する？');
  await page.locator('.row').nth(3).click();
  await says(heard, 'なんて よむかな？', 'やま', 'やまのぼり', 'ふじさん');
  await page.locator('.panel .words button').first().click();
  await says(heard, 'やまのぼり');
  await press(page, 'よむ');
  await page.waitForTimeout(700);
  expect(await heard()).toEqual(['これは なんて よむ？']); // 答えになるので、読みは言わない
  const other = (await page.locator('.choice:not([aria-label="やま"])').first().getAttribute('aria-label'))!;
  await press(page, other);
  await says(heard, `「${other}」は これじゃ ないよ`, 'もういちど えらんでね');
  await press(page, 'やま');
  await says(heard, 'せいかい！', 'やま');
  await press(page, 'もどる');
  await says(heard, 'どれに する？');
  await press(page, 'しぜんの よみかた クイズ');
  await says(heard, (await page.locator('.listen span').textContent())!, 'どの かんじかな？');
});

test('行を選ぶと行の名前を、シールちょうを開くと次のシールまでの回数を話す', async ({ page }) => {
  const heard = await listen(page);
  await seed(page, { stickers: ['hira-a'], randomRows: { hira: ['a'] } });
  await page.goto('');
  await press(page, /ランダムで/);
  await says(heard, 'どこから だす？');
  await page.locator('.chip').nth(1).click();
  await says(heard, 'かぎょう');
  await press(page, 'もどる');
  await says(heard, 'ゆびで かこう！');
  await press(page, 'シールちょう');
  await says(heard, 'シールちょう');
  await press(page, 'うさぎ');
  await says(heard, 'うさぎ');
});

async function openParents(page: Page): Promise<void> {
  const box = (await page.locator('.hold').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(page.getByRole('heading', { name: 'おうちのひと' })).toBeVisible({ timeout: 5000 });
  await page.mouse.up();
}

test('ひっこしコードで、別の機器に記録とシールを移せる', async ({ page, browser, contextOptions, baseURL }) => {
  await seed(page, { name: 'はなこ', kana: { ...traced('あいうえ'), お: { plays: 4, cleared: true, frees: 3, reads: 0, misses: [1], lastPlayed: '2026-12-26' } }, stickers: ['hira-a'], gems: 3, settings: { level: 'gentle' } });
  await page.goto('');
  await openParents(page);
  await press(page, 'ひっこしコードを作る');
  const box = page.getByLabel('ひっこしコード', { exact: true });
  await expect(box).toHaveValue(/^AIUEO1-/);
  const code = await box.inputValue();

  const other = await (await browser.newContext({ ...contextOptions, baseURL })).newPage();
  await seed(other, { kana: traced('か'), stickers: ['kata-a'] });
  await other.goto('');
  await openParents(other);
  const field = other.getByLabel('ひっこしコードを貼りつける欄');
  // 貼りつけに要る長押しメニューは、入力欄でだけ出せる
  const menu = (selector: string) => other.locator(selector).first().evaluate((el) => el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
  expect(await menu('h2')).toBe(false);
  expect(await menu('textarea[placeholder]')).toBe(true);
  await field.fill(code.slice(0, -10));
  await press(other, '記録をとりこむ');
  await expect(other.locator('small.warn')).toContainText('コードを読めませんでした');
  await field.fill(code);
  await press(other, '記録をとりこむ');
  await expect(other.locator('.tip.done')).toHaveText('記録をとりこみました。書けた文字 6、シール 2枚 になりました。');
  await expect(other.getByLabel(/お子さんの名前/)).toHaveValue('はなこ');
  await other.reload();
  expect(await saved(other)).toMatchObject({ name: 'はなこ', gems: 3, stickers: ['kata-a', 'hira-a'], settings: { level: 'gentle' }, kana: { お: { plays: 4, frees: 3 }, か: { cleared: true } } });
  await other.context().close();
});
