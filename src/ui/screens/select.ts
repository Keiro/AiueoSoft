import { backButton, type App, type Screen } from '../../app.ts';
import { KANJI_ROWS } from '../../data/kanji.ts';
import { rowsOf } from '../../data/rows.ts';
import { TALK } from '../../data/talk.ts';
import { h } from '../dom.ts';
import { glyph } from '../glyph.ts';
import { badge, markOf, scriptToggle } from './common.ts';
import { home } from './home.ts';
import { startRow } from './modes.ts';
import { readingQuiz } from './quiz.ts';

export function selectRow(app: App): Screen {
  const back = () => app.show(home);
  const kana = app.script === 'hira' || app.script === 'kata';
  const title = kana ? TALK.whichRow : TALK.whichOne;
  void app.sound.speak(title);
  const el = h(
    'main',
    { class: `select ${app.script}` },
    h('header', {}, backButton(back), h('h2', {}, title), scriptToggle(app, () => app.show(selectRow))),
    h(
      'div',
      { class: 'rows' },
      ...rowsOf(app.script).map((row, i) => {
        const { chars } = row;
        const marks = chars.map((c) => markOf(app.store, c));
        const count = (m: string) => marks.filter((x) => x === m).length;
        const button = h(
          'button',
          {
            class: 'row',
            style: `--row:${row.color};--n:${Math.max(5, chars.length)}`,
            'aria-label': `${row.title}(${chars.length}もじの うち なぞる ${count('star') + count('gem')}もじ、じぶんで ${count('gem')}もじ)`,
            onclick: () => startRow(app, row),
          },
          app.script === 'kanji' ? h('span', { class: 'head text' }, row.title) : h('span', { class: 'head' }, glyph(chars[0]!, 9)),
          ...chars.map((c, k) => h('span', { class: 'cell' }, glyph(c, 7), badge(marks[k]!))),
        );
        if (app.script !== 'kanji') return button;
        const start = () => (app.sound.tap(), app.show(readingQuiz(KANJI_ROWS[i]!)));
        return h('div', { class: 'row-set' }, button, h('button', { class: 'to-quiz', 'aria-label': `${row.title}の よみかた クイズ`, onclick: start }, h('b', { 'aria-hidden': 'true' }, '？'), 'クイズ'));
      }),
    ),
  );
  return { el, back };
}
