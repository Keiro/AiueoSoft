import { backButton, type App, type Screen } from '../../app.ts';
import { h } from '../dom.ts';
import { STICKERS, stickerArt } from '../stickers.ts';
import { badge, gemCount, scriptToggle } from './common.ts';
import { home } from './home.ts';

export function stickerBook(app: App): Screen {
  const back = () => app.show(home);
  const have = new Set(app.store.data.stickers);
  const page = (title: string, treasure: boolean) =>
    h(
      'section',
      { class: treasure ? 'special' : '' },
      h('h3', {}, badge(treasure ? 'gem' : 'star'), title),
      h(
        'div',
        { class: 'sheet' },
        ...STICKERS.filter((x) => x.script === app.script && x.treasure === treasure).map((x) =>
          have.has(x.id)
            ? h('button', { class: 'slot got', 'aria-label': x.label, onclick: () => (app.sound.tap(), app.sound.speak(x.label)) }, stickerArt(x.id), h('span', {}, x.label))
            : h('div', { class: 'slot', 'aria-label': 'まだ ないよ' }, h('b', {}, '？')),
        ),
      ),
    );
  return {
    el: h(
      'main',
      { class: `book ${app.script}` },
      h('header', {}, backButton(back), h('h2', {}, 'シールちょう'), gemCount(app.store), h('p', { class: 'count' }, `${have.size} / ${STICKERS.length}`)),
      scriptToggle(app, () => app.show(stickerBook)),
      page('じぶんで かくと もらえる とくべつな シール', true),
      page('なぞると もらえる シール', false),
    ),
    back,
    say: 'シールちょう',
  };
}
