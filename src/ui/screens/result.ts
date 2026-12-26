import type { ScreenFactory } from '../../app.ts';
import { TALK } from '../../data/talk.ts';
import { chick } from '../chick.ts';
import { h } from '../dom.ts';
import { glyph } from '../glyph.ts';
import { badge, confetti, type Mark } from './common.ts';
import { home } from './home.ts';

export interface Finish {
  chars: string[];
  back: () => void;
  again: () => void;
  next?: { label: string; go: () => void };
}

export const result =
  (plan: Finish, written: ReadonlyMap<number, Mark>): ScreenFactory =>
  (app) => {
    const goHome = () => app.show(home);
    const el = h(
      'main',
      { class: 'result' },
      h('h2', {}, TALK.finished),
      h(
        'div',
        { class: 'written' },
        ...plan.chars.map((c, i) =>
          h('span', { class: 'cell' }, glyph(c, 8), badge(written.get(i) ?? null)),
        ),
      ),
      chick([...written.values()].includes('gem') ? 'hop crowned' : 'hop'),
      h(
        'div',
        { class: 'actions' },
        h('button', { class: 'big soft', onclick: goHome }, 'おわる'),
        h('button', { class: 'big sub-main', onclick: plan.again }, 'もういっかい'),
        plan.next && h('button', { class: 'big main', onclick: plan.next.go }, plan.next.label),
      ),
    );
    confetti(el, 60);
    app.sound.fanfare();
    void app.sound.speak(TALK.finished, 700);
    return { el, back: plan.back };
  };
