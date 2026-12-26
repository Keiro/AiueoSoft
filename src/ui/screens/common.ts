import { backButton, type App, type Screen } from '../../app.ts';
import type { Store } from '../../core/progress.ts';
import { COURSES } from '../../data/rows.ts';
import { chick } from '../chick.ts';
import { art, h, reducedMotion } from '../dom.ts';
import { GEM } from '../treasures.ts';

/** 書けた文字につける印。star: なぞる / gem: じぶんで */
export type Mark = 'star' | 'gem';

export const gem = (cls = '') => art('0 0 100 112', `<g transform="translate(0,0)">${GEM}</g>`, `gem ${cls}`);

export const badge = (mark: Mark | null): Element =>
  mark === 'gem' ? gem('on') : h('i', { class: mark ? 'star on' : 'star' });

export const markOf = (store: Store, char: string): Mark | null =>
  store.isMastered(char) ? 'gem' : store.isCleared(char) ? 'star' : null;

/** 集めた宝石の数 */
export const gemCount = (store: Store): HTMLElement =>
  h('p', { class: 'gems', 'aria-label': `ほうせき ${store.data.gems}こ` }, gem(), h('b', {}, String(store.data.gems)));

/** ひらがな・カタカナ・ABC・abc・かんじ の切り替え */
export function scriptToggle(app: App, onChange: () => void): HTMLElement {
  return h(
    'div',
    { class: 'toggle' },
    ...COURSES.map(({ id, short, label }) =>
      h(
        'button',
        {
          class: `seg ${id}`,
          'aria-pressed': String(app.script === id),
          'aria-label': label,
          onclick: () => {
            if (app.script === id) return;
            app.setScript(id);
            app.sound.tap();
            onChange();
            void app.sound.speak(label);
          },
        },
        short,
      ),
    ),
  );
}

/** ひよこの一言と、大きなボタンだけの画面 */
export function messageScreen(app: App, opts: {
  text: string[];
  button: string;
  go: () => void;
  back: () => void;
}): Screen {
  void app.sound.speak(opts.text);
  return {
    el: h(
      'main',
      { class: 'message' },
      backButton(opts.back),
      h('p', { class: 'bubble' }, ...opts.text.map((t) => h('span', {}, t))),
      chick('hop'),
      h('button', { class: 'big main', onclick: opts.go }, opts.button),
    ),
    back: opts.back,
  };
}

const COLORS = ['#ff6f91', '#ffc93c', '#5cbf7a', '#3ba3dc', '#9b7be0', '#ff9a3c'];

/** jewel: 「じぶんで」で書けたときの、宝石と星の紙ふぶき */
export function confetti(parent: HTMLElement, count = 36, kind: 'paper' | 'jewel' = 'paper'): void {
  if (reducedMotion()) return;
  const box = h('div', { class: `confetti ${kind}`, 'aria-hidden': 'true' });
  for (let i = 0; i < count; i++) {
    const r = Math.random;
    box.append(
      h('i', {
        style: `left:${r() * 100}%;background:${COLORS[i % COLORS.length]};--turn:${Math.round(r() * 900 - 450)}deg;--sway:${Math.round(r() * 160 - 80)}px;animation-delay:${(r() * 0.5).toFixed(2)}s;animation-duration:${(1.8 + r() * 1.2).toFixed(2)}s;${kind === 'paper' ? `border-radius:${i % 3 ? 3 : 50}px` : ''}`,
      }),
    );
  }
  parent.append(box);
  setTimeout(() => box.remove(), 3800);
}

/** まだ選べないしるし */
export const lock = () =>
  art('0 0 40 44', '<path d="M11,20v-6a9,9 0 0 1 18,0v6" fill="none" stroke="#8d86a0" stroke-width="5"/><rect x="4" y="18" width="32" height="24" rx="8" fill="#ffc93c" stroke="#fff" stroke-width="2"/><circle cx="20" cy="28" r="3.500" fill="#4b3b5a"/><path d="M20,29v6" stroke="#4b3b5a" stroke-width="3" stroke-linecap="round"/>', 'lock');

/** 押し続けると開くボタン(子どもの誤操作を防ぐ) */
export function holdButton(label: string, ms: number, onDone: () => void): HTMLElement {
  let timer = 0;
  const start = () => {
    if (timer) return;
    btn.classList.add('holding');
    timer = window.setTimeout(() => {
      stop();
      onDone();
    }, ms);
  };
  const stop = () => {
    clearTimeout(timer);
    timer = 0;
    btn.classList.remove('holding');
  };
  const btn = h(
    'button',
    {
      class: 'hold',
      style: `--hold:${ms}ms`,
      'aria-label': `${label}(${ms / 1000}秒おしつづける)`,
      onpointerdown: start,
      onpointerup: stop,
      onpointerleave: stop,
      onpointercancel: stop,
      onkeydown: (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && start(),
      onkeyup: stop,
      onblur: stop,
    },
    h('span', {}, label),
    h('small', {}, 'ながおし'),
  );
  return btn;
}
