import type { App, Screen } from '../../app.ts';
import { stickerId } from '../../core/progress.ts';
import { courseOf } from '../../data/rows.ts';
import { TALK } from '../../data/talk.ts';
import { chick } from '../chick.ts';
import { h } from '../dom.ts';
import { glyph } from '../glyph.ts';
import { stickerArt } from '../stickers.ts';
import { gemCount, holdButton, scriptToggle } from './common.ts';
import { startName, startWeak } from './modes.ts';
import { parents } from './parents.ts';
import { randomRange } from './range.ts';
import { selectRow } from './select.ts';
import { stickerBook } from './stickerBook.ts';

export function home(app: App): Screen {
  const { sample, rows } = courseOf(app.script);
  const colors = [0, 1, 3, 5, 7].map((i) => courseOf('hira').rows[i]!.color);
  const open = (factory: (app: App) => Screen) => () => {
    app.sound.tap();
    app.show(factory);
  };
  const el = h(
    'main',
    { class: `home ${app.script}` },
    h('div', { class: 'cloud c1' }),
    h('div', { class: 'cloud c2' }),
    h('div', { class: 'hill h1' }),
    h('div', { class: 'hill h2' }),
    gemCount(app.store),
    holdButton('おうちのひと', 3000, () => app.show(parents)),
    h(
      'h1',
      { 'aria-label': 'ゆびで あいうえお' },
      ...sample.map((c, i) => h('span', { style: `color:${colors[i]}` }, glyph(c, 9))),
    ),
    h('p', { class: 'lead' }, TALK.home),
    scriptToggle(app, () => app.show(home)),
    h(
      'div',
      { class: 'modes' },
      h('button', { class: 'mode choose', onclick: open(selectRow) }, glyph(sample[0]!, 9), h('span', {}, 'えらんで', h('br'), 'かく')),
      h('button', { class: 'mode random', onclick: open(randomRange) }, h('b', { 'aria-hidden': 'true' }, '？'), h('span', {}, 'ランダムで', h('br'), 'かく')),
    ),
    h(
      'div',
      { class: 'subs' },
      h('button', { class: 'sub book', onclick: open(stickerBook) }, stickerArt(app.store.data.stickers.filter((id) => id.startsWith(`${app.script}-`)).at(-1) ?? stickerId(app.script, rows[0]!.id)), 'シールちょう'),
      h('button', { class: 'sub weak', onclick: () => startWeak(app) }, 'にがて れんしゅう'),
      h('button', { class: 'sub name', onclick: () => startName(app) }, 'なまえを かく'),
    ),
    chick(),
  );
  void app.sound.speak(TALK.home);
  return { el, back: null };
}
