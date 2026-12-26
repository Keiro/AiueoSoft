import { backButton, type App, type Screen } from '../../app.ts';
import { rowsOf, rowSpeech } from '../../data/rows.ts';
import { TALK } from '../../data/talk.ts';
import { h } from '../dom.ts';
import { glyph } from '../glyph.ts';
import { scriptToggle } from './common.ts';
import { home } from './home.ts';
import { startRandom } from './modes.ts';

/** ランダムで出す行を選ぶ */
export function randomRange(app: App): Screen {
  const back = () => app.show(home);
  const { randomRows } = app.store.data;
  const rows = rowsOf(app.script);
  const kana = app.script === 'hira' || app.script === 'kata';
  const chosen = new Set(randomRows[app.script]);

  const chips = rows.map((row) =>
    h(
      'button',
      {
        class: 'chip',
        style: `--row:${row.color}`,
        onclick: () => {
          if (chosen.has(row.id)) chosen.delete(row.id);
          else chosen.add(row.id);
          update();
          if (chosen.has(row.id)) void app.sound.speak(rowSpeech(app.script, row));
        },
      },
      glyph(row.chars[0]!, 9),
      h('span', {}, kana ? 'ぎょう' : row.title),
      h('i', { class: 'check' }),
    ),
  );
  const all = h(
    'button',
    {
      class: 'big soft',
      onclick: () => {
        const full = chosen.size === rows.length;
        chosen.clear();
        if (!full) rows.forEach((r) => chosen.add(r.id));
        update();
      },
    },
    'ぜんぶ',
  );
  const go = h('button', { class: 'big main', onclick: () => startRandom(app) }, 'はじめる');

  function show(): void {
    chips.forEach((c, i) => c.setAttribute('aria-pressed', String(chosen.has(rows[i]!.id))));
    all.setAttribute('aria-pressed', String(chosen.size === rows.length));
    go.disabled = chosen.size === 0;
  }
  function update(): void {
    app.sound.tap();
    show();
    if (chosen.size === 0) return;
    randomRows[app.script] = rows.filter((r) => chosen.has(r.id)).map((r) => r.id);
    app.store.save();
  }
  show();
  void app.sound.speak(TALK.whereFrom);

  return {
    el: h(
      'main',
      { class: `range ${app.script}` },
      h('header', {}, backButton(back), h('h2', {}, TALK.whereFrom), scriptToggle(app, () => app.show(randomRange))),
      h('div', { class: 'chips' }, ...chips),
      h('div', { class: 'actions' }, all, go),
    ),
    back,
  };
}
