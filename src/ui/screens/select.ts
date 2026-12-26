import { backButton, type App, type Screen } from '../../app.ts';
import { ROWS, rowChars } from '../../data/rows.ts';
import { h } from '../dom.ts';
import { glyph } from '../glyph.ts';
import { scriptToggle } from './common.ts';
import { home } from './home.ts';
import { startRow } from './modes.ts';

export function selectRow(app: App): Screen {
  const back = () => app.show(home);
  const el = h(
    'main',
    { class: `select ${app.script}` },
    h('header', {}, backButton(back), h('h2', {}, 'どの ぎょうに する？'), scriptToggle(app, () => app.show(selectRow))),
    h(
      'div',
      { class: 'rows' },
      ...ROWS.map((row) => {
        const chars = rowChars(row, app.script);
        const stars = chars.filter((c) => app.store.isCleared(c)).length;
        return h(
          'button',
          {
            class: 'row',
            style: `--row:${row.color}`,
            'aria-label': `${chars[0]}ぎょう(${chars.length}もじの うち ${stars}もじ かけた)`,
            onclick: () => startRow(app, row),
          },
          h('span', { class: 'head' }, glyph(chars[0]!, 9)),
          ...chars.map((c) =>
            h('span', { class: 'cell' }, glyph(c, 7), h('i', { class: app.store.isCleared(c) ? 'star on' : 'star' })),
          ),
        );
      }),
    ),
  );
  return { el, back, say: 'どの ぎょうに する？' };
}
