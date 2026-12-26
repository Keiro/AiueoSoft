import type { ScreenFactory } from '../../app.ts';
import { chick } from '../chick.ts';
import { h } from '../dom.ts';
import { glyph } from '../glyph.ts';
import { confetti } from './common.ts';
import { home } from './home.ts';
import type { Practice } from './practice.ts';

export const result =
  (plan: Practice, written: ReadonlySet<number>): ScreenFactory =>
  (app) => {
    const goHome = () => app.show(home);
    const el = h(
      'main',
      { class: 'result' },
      h('h2', {}, 'できたね！'),
      h(
        'div',
        { class: 'written' },
        ...plan.chars.map((c, i) =>
          h('span', { class: 'cell' }, glyph(c, 8), h('i', { class: written.has(i) ? 'star on' : 'star' })),
        ),
      ),
      chick('hop'),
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
    return { el, back: plan.back, say: 'できたね！' };
  };
