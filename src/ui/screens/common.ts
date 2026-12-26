import { backButton, type App, type Screen } from '../../app.ts';
import type { Script } from '../../data/rows.ts';
import { chick } from '../chick.ts';
import { h, reducedMotion } from '../dom.ts';

/** ひらがな / カタカナの切り替え */
export function scriptToggle(app: App, onChange: () => void): HTMLElement {
  const make = (script: Script, label: string) =>
    h(
      'button',
      {
        class: `seg ${script}`,
        'aria-pressed': String(app.script === script),
        onclick: () => {
          if (app.script === script) return;
          app.setScript(script);
          app.sound.tap();
          app.sound.speak(label);
          onChange();
        },
      },
      label,
    );
  return h('div', { class: 'toggle' }, make('hira', 'ひらがな'), make('kata', 'カタカナ'));
}

/** ひよこの一言と、大きなボタンだけの画面 */
export function messageScreen(opts: {
  text: string[];
  button: string;
  go: () => void;
  back: () => void;
}): Screen {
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
    say: opts.text.join('、'),
  };
}

const COLORS = ['#ff6f91', '#ffc93c', '#5cbf7a', '#3ba3dc', '#9b7be0', '#ff9a3c'];

export function confetti(parent: HTMLElement, count = 36): void {
  if (reducedMotion()) return;
  const box = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < count; i++) {
    const r = Math.random;
    box.append(
      h('i', {
        style: `left:${r() * 100}%;background:${COLORS[i % COLORS.length]};--turn:${Math.round(r() * 900 - 450)}deg;--sway:${Math.round(r() * 160 - 80)}px;animation-delay:${(r() * 0.5).toFixed(2)}s;animation-duration:${(1.8 + r() * 1.2).toFixed(2)}s;border-radius:${i % 3 ? 3 : 50}px`,
      }),
    );
  }
  parent.append(box);
  setTimeout(() => box.remove(), 3800);
}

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
