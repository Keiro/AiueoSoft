import { backButton, type App, type Screen } from '../../app.ts';
import { h } from '../dom.ts';
import { TALK, untilLine } from '../../data/talk.ts';
import { stampCount, stamps } from '../party.ts';
import { STICKERS, stickerArt, type StickerInfo } from '../stickers.ts';
import { badge, gem, gemCount, scriptToggle } from './common.ts';
import { home } from './home.ts';

export function stickerBook(app: App): Screen {
  const back = () => app.show(home);
  const have = new Set(app.store.data.stickers);
  const slots = (list: StickerInfo[]) =>
    h(
      'div',
      { class: 'sheet' },
      ...list.map((x) =>
        have.has(x.id)
          ? h('button', { class: 'slot got', 'aria-label': x.label, onclick: () => (app.sound.tap(), void app.sound.speak(x.label)) }, stickerArt(x.id), h('span', {}, x.label))
          : h('div', { class: 'slot', 'aria-label': 'まだ ないよ' }, h('b', {}, '？'), x.kind === 'milestone' && h('span', {}, `${x.id.replace('free-', '')}かい`)),
      ),
    );
  const page = (title: string, kind: 'friend' | 'treasure') =>
    h('section', { class: kind === 'treasure' ? 'special' : '' }, h('h3', {}, badge(kind === 'treasure' ? 'gem' : 'star'), title), slots(STICKERS.filter((x) => x.script === app.script && x.kind === kind)));

  const filled = stampCount(app.store);
  const milestone = h(
    'section',
    { class: 'milestones' },
    h('h3', {}, gem(), 'じぶんで 10かい かけるたびに もらえる ごほうびシール'),
    h('p', { class: 'until' }, h('span', {}, `いままで ${app.store.freeTotal}かい`), filled === null ? h('b', {}, TALK.bookFull) : h('b', {}, `あと ${app.store.untilMilestone}かい！`), filled === null ? null : stamps(filled)),
    slots(STICKERS.filter((x) => x.kind === 'milestone')),
  );
  void app.sound.speak([TALK.book, filled === null ? TALK.bookFull : untilLine(app.store.untilMilestone, false)]);
  return {
    el: h(
      'main',
      { class: `book ${app.script}` },
      h('header', {}, backButton(back), h('h2', {}, TALK.book), gemCount(app.store), h('p', { class: 'count' }, `${have.size} / ${STICKERS.length}`)),
      milestone,
      scriptToggle(app, () => app.show(stickerBook)),
      page('じぶんで ぜんぶ かくと もらえる とくべつな シール', 'treasure'),
      page('なぞると もらえる シール', 'friend'),
    ),
    back,
  };
}
