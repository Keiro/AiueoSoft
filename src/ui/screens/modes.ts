import type { App } from '../../app.ts';
import { isNameChar } from '../../data/kana.ts';
import { KANJI_ROWS } from '../../data/kanji.ts';
import { rowsOf, type Row } from '../../data/rows.ts';
import { NO_NAME, NO_WEAK } from '../../data/talk.ts';
import { messageScreen } from './common.ts';
import { home } from './home.ts';
import { practice } from './practice.ts';
import { readingQuiz } from './quiz.ts';
import { randomRange } from './range.ts';
import { selectRow } from './select.ts';

// どのモードも「文字の並び」を作って、練習画面に渡すだけにする。

export function startRow(app: App, row: Row): void {
  app.sound.tap();
  const rows = rowsOf(app.script);
  const following = rows[rows.indexOf(row) + 1];
  const kanji = app.script === 'kanji' && KANJI_ROWS.find((r) => r.id === row.id);
  app.show(
    practice({
      chars: row.chars,
      start: 'watch',
      tabs: true,
      back: () => app.show(selectRow),
      again: () => startRow(app, row),
      // 漢字は、書いたあとに読みかたを確かめる
      ...(kanji
        ? { next: { label: 'よみかた クイズ', go: () => (app.sound.tap(), app.show(readingQuiz(kanji))) } }
        : following && { next: { label: 'つぎに すすむ', go: () => startRow(app, following) } }),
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
    app.show((a) =>
      messageScreen(a, {
        text: NO_WEAK,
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
  const chars = [...app.store.data.name].filter(isNameChar);
  if (chars.length === 0) {
    app.show((a) =>
      messageScreen(a, {
        text: NO_NAME,
        button: 'もどる',
        go: back,
        back,
      }),
    );
    return;
  }
  app.show(practice({ chars, start: 'watch', tabs: true, back, again: () => startName(app) }));
}
