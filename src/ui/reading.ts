import { toKana, rubyParts, type KanjiInfo } from '../data/kanji.ts';
import type { Info } from '../data/info.ts';
import { ja, type Speech } from '../data/rows.ts';
import { h } from './dom.ts';
import { glyph } from './glyph.ts';
import { picture } from './pictures.ts';

/** 「{山|やま}のぼり」を、ふりがなつきで表示する */
export const ruby = (text: string): HTMLElement =>
  h('span', { class: 'ruby' }, ...rubyParts(text).map((p) => (p.ruby ? h('ruby', {}, p.text, h('rt', {}, p.ruby)) : p.text)));

/** 練習中に出しておく、絵と読みのカード。押すと読みあげる */
export const infoCard = (info: Info, speak: (speech: Speech) => void): HTMLElement =>
  h(
    'button',
    { class: 'info', 'aria-label': `よみかたを きく: ${[info.yomi, ...info.words].map(toKana).join('。')}`, onclick: () => speak(info.say) },
    picture(info.pic),
    h('span', { class: 'yomi' }, ruby(info.yomi)),
    h('span', { class: 'words' }, ...info.words.map(ruby)),
  );

/** 書く前に、絵・読み・ことばを大きく見せる。それぞれ押すと読みあげる */
export const introPanel = (char: string, info: Info, speak: (speech: Speech) => void): HTMLElement =>
  h(
    'div',
    { class: 'panel intro' },
    h('div', { class: 'lead-pic' }, picture(info.pic), glyph(char, 9)),
    h('button', { class: 'yomi', onclick: () => speak(ja(toKana(info.yomi))) }, ruby(info.yomi)),
    h('div', { class: 'words' }, ...info.words.map((w) => h('button', { onclick: () => speak(ja(toKana(w))) }, ruby(w)))),
  );

export interface Quiz {
  /** read: 漢字を見て読みを選ぶ / pick: 読みを聞いて漢字を選ぶ */
  kind: 'read' | 'pick';
  target: KanjiInfo;
  choices: KanjiInfo[];
  speak: (speech: Speech) => void;
  onWrong: (chosen: KanjiInfo) => void;
  /** first: 1回で当てたか */
  onRight: (first: boolean) => void;
}

export function quizPanel({ kind, target, choices, speak, onWrong, onRight }: Quiz): HTMLElement {
  let misses = 0;
  let done = false;
  const buttons = choices.map((k) => {
    const btn = h(
      'button',
      {
        class: 'choice',
        'aria-label': kind === 'read' ? k.say : k.char,
        onclick: () => {
          if (done) return;
          if (k !== target) {
            misses++;
            btn.classList.add('wrong');
            btn.disabled = true;
            onWrong(k);
            return;
          }
          done = true;
          btn.classList.add('right');
          panel.classList.add('answered');
          onRight(misses === 0);
        },
      },
      ...(kind === 'read' ? [picture(k.pic), h('span', {}, k.say)] : [glyph(k.char, 9)]),
    );
    return btn;
  });
  const prompt =
    kind === 'read'
      ? h('div', { class: 'ask' }, glyph(target.char, 9))
      : h('button', { class: 'ask listen', 'aria-label': `もういちど きく: ${target.say}`, onclick: () => speak(ja(target.say)) }, h('b', { 'aria-hidden': 'true' }, '🔊'), h('span', {}, target.say));
  const panel = h('div', { class: `panel quiz ${kind}` }, prompt, h('div', { class: 'choices' }, ...buttons));
  return panel;
}
