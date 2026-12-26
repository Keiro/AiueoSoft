import type { App } from '../../app.ts';
import { hasKana } from '../../data/kana.ts';
import { ROWS, rowChars, type Row } from '../../data/rows.ts';
import { messageScreen } from './common.ts';
import { home } from './home.ts';
import { practice } from './practice.ts';
import { randomRange } from './range.ts';
import { selectRow } from './select.ts';

// どのモードも「文字の並び」を作って、練習画面に渡すだけにする。

export function startRow(app: App, row: Row): void {
  app.sound.tap();
  const following = ROWS[ROWS.indexOf(row) + 1];
  app.show(
    practice({
      chars: rowChars(row, app.script),
      start: 'watch',
      tabs: true,
      back: () => app.show(selectRow),
      again: () => startRow(app, row),
      ...(following && { next: { label: 'つぎの ぎょう', go: () => startRow(app, following) } }),
    }),
  );
}

export function startRandom(app: App): void {
  app.sound.tap();
  app.show(
    practice({
      chars: app.store.drawRandom(),
      start: app.store.data.settings.randomStep,
      tabs: false,
      back: () => app.show(randomRange),
      again: () => startRandom(app),
    }),
  );
}

export function startWeak(app: App): void {
  app.sound.tap();
  const back = () => app.show(home);
  const chars = app.store.weakChars();
  if (chars.length === 0) {
    app.show(() =>
      messageScreen({
        text: ['にがてな もじは', 'いまは ないよ！'],
        button: 'ランダムで かく',
        go: () => app.show(randomRange),
        back,
      }),
    );
    return;
  }
  app.show(practice({ chars, start: 'watch', tabs: false, back, again: () => startWeak(app) }));
}

export function startName(app: App): void {
  app.sound.tap();
  const back = () => app.show(home);
  const chars = [...app.store.data.name].filter(hasKana);
  if (chars.length === 0) {
    app.show(() =>
      messageScreen({
        text: ['おうちの ひとに', 'なまえを いれて もらってね'],
        button: 'もどる',
        go: back,
        back,
      }),
    );
    return;
  }
  app.show(practice({ chars, start: 'watch', tabs: true, back, again: () => startName(app) }));
}
