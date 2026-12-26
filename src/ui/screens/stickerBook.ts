import { backButton, type App, type Screen } from '../../app.ts';
import { h } from '../dom.ts';
import { STICKERS, stickerArt } from '../stickers.ts';
import { home } from './home.ts';

export function stickerBook(app: App): Screen {
  const back = () => app.show(home);
  const have = new Set(app.store.data.stickers);
  const page = (title: string, script: string) =>
    h(
      'section',
      { class: script },
      h('h3', {}, title),
      h(
        'div',
        { class: 'sheet' },
        ...STICKERS.filter((x) => x.id.startsWith(script)).map((x) =>
          have.has(x.id)
            ? h('button', { class: 'slot got', 'aria-label': x.label, onclick: () => (app.sound.tap(), app.sound.speak(x.label)) }, stickerArt(x.id), h('span', {}, x.label))
            : h('div', { class: 'slot', 'aria-label': 'まだ ないよ' }, h('b', {}, '？')),
        ),
      ),
    );
  return {
    el: h(
      'main',
      { class: 'book' },
      h('header', {}, backButton(back), h('h2', {}, 'シールちょう'), h('p', { class: 'count' }, `${have.size} / ${STICKERS.length}`)),
      page('ひらがな', 'hira'),
      page('カタカナ', 'kata'),
    ),
    back,
    say: 'シールちょう',
  };
}
