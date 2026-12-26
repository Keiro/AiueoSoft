import { backButton, type App, type ScreenFactory } from '../../app.ts';
import { shuffle } from '../../core/picker.ts';
import { choicesFor } from '../../core/quiz.ts';
import { KANJI_ROWS, type KanjiRow } from '../../data/kanji.ts';
import { rowsOf } from '../../data/rows.ts';
import { chick } from '../chick.ts';
import { h } from '../dom.ts';
import { quizPanel } from '../reading.ts';
import { confetti, type Mark } from './common.ts';
import { startRow } from './modes.ts';
import { result } from './result.ts';
import { selectRow } from './select.ts';

const ALL = KANJI_ROWS.flatMap((r) => r.items);

/** よみかた クイズ。読みを聞いて、その漢字を3つから選ぶ */
export const readingQuiz =
  (row: KanjiRow): ScreenFactory =>
  (app: App) => {
    const { store, sound } = app;
    const items = shuffle(row.items);
    const marks = new Map<number, Mark>();
    const back = () => app.show(selectRow);
    let at = 0;
    let timer = 0;

    const dots = h('nav', { class: 'dots' });
    const bubble = h('p', { class: 'bubble', 'aria-live': 'polite' });
    const bird = chick();
    const buttons = h('div', { class: 'buttons' });
    const stage = h('div', { class: 'stage' });
    const say = (...lines: string[]) => bubble.replaceChildren(...lines.map((l) => h('span', {}, l)));
    const el = h(
      'main',
      { class: `practice kanji quizzing${store.data.settings.leftHanded ? ' left' : ''}` },
      h('header', {}, backButton(back), dots),
      stage,
      h('aside', {}, bubble, bird, buttons),
    );
    const rows = rowsOf('kanji');
    const following = rows[rows.findIndex((r) => r.id === row.id) + 1];
    const finish = result(
      {
        chars: items.map((k) => k.char),
        back,
        again: () => app.show(readingQuiz(row)),
        ...(following && { next: { label: 'つぎに すすむ', go: () => startRow(app, following) } }),
      },
      marks,
    );

    function drawDots(): void {
      dots.replaceChildren(...items.map((_, i) => h('i', { class: `${i === at ? 'now' : ''}${marks.has(i) ? ` ok ${marks.get(i)}` : ''}` })));
    }

    /** 練習画面と同じ「つぎに すすむ」。まだ答えていなくても、とばせる */
    function drawNext(ready: boolean): void {
      const next = () => {
        clearTimeout(timer);
        sound.tap();
        if (at === items.length - 1) return app.show(finish);
        at++;
        ask();
      };
      buttons.replaceChildren(h('button', { class: ready ? 'big main next' : 'big main', onclick: next }, 'つぎに すすむ'));
    }

    function ask(): void {
      const target = items[at]!;
      drawDots();
      bird.classList.remove('hop', 'crowned');
      drawNext(false);
      say('どの かんじかな？');
      sound.speak(`${target.say}。どの かんじかな？`);
      stage.replaceChildren(
        quizPanel({
          kind: 'pick',
          target,
          choices: choicesFor(target, row.items, ALL),
          speak: (t) => sound.speak(t),
          onWrong: (k) => {
            say(`それは「${k.say}」`, 'もういちど えらんでね');
            sound.hint();
            sound.speak(`それは、${k.say}`);
          },
          onRight: (first) => {
            marks.set(at, first ? 'gem' : 'star');
            if (first) store.recordRead(target.char);
            drawDots();
            bird.classList.add('hop', ...(first ? ['crowned'] : []));
            say('せいかい！', first ? 'ほうせきを もらったよ' : 'よく できました');
            if (first) sound.sparkle();
            else sound.success();
            confetti(el, 30, first ? 'jewel' : 'paper');
            timer = window.setTimeout(() => sound.speak(`せいかい。${target.say}`), 900);
            drawNext(true);
          },
        }),
      );
    }

    ask();
    return { el, back, destroy: () => clearTimeout(timer) };
  };
