import { backButton, type App, type ScreenFactory } from '../../app.ts';
import { directionHint, getKana } from '../../data/kana.ts';
import { readingOf, scriptOf } from '../../data/rows.ts';
import { chick } from '../chick.ts';
import { h } from '../dom.ts';
import { glyph } from '../glyph.ts';
import { STICKERS, stickerArt } from '../stickers.ts';
import { WritingPad, type Step, type Trouble } from '../writingPad.ts';
import { confetti } from './common.ts';
import { result } from './result.ts';

export interface Practice {
  chars: string[];
  start: 'watch' | Step;
  /** 上に文字を並べて、行き来できるようにする(ランダムでは次の文字を見せない) */
  tabs: boolean;
  back: () => void;
  again: () => void;
  next?: { label: string; go: () => void };
}

const TROUBLE: Record<Trouble, string> = {
  start: 'ここから だよ',
  reverse: 'はんたいむき だよ',
  order: 'さきに こっちだよ',
  lost: 'せんの うえを ゆっくりね',
  shape: 'もういちど かいてみよう',
};
const PRAISE = ['よく できました', 'すごい！', 'じょうず！', 'やったね！', 'きれいに かけたね'];

export const practice =
  (plan: Practice): ScreenFactory =>
  (app: App) => {
    const { store, sound } = app;
    const written = new Set<number>();
    const timers = new Set<number>();
    let at = 0;
    let step: 'watch' | Step = plan.start;
    let alive = true;
    /** もらったが、まだ見せていないシール */
    let pending: string | null = null;

    const later = (ms: number, f: () => void) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        f();
      }, ms);
      timers.add(id);
    };
    const char = () => plan.chars[at]!;
    const strokes = () => getKana(char()).strokes;

    const pad = new WritingPad({
      onWait: (i) => {
        if (step === 'watch') return;
        say(`${i + 1}かくめ だよ`, step === 'trace' ? directionHint(strokes()[i]!.points) : 'じぶんで かいてみよう');
      },
      onStroke: () => sound.stroke(),
      onMiss: (i, why) => {
        store.recordMiss(char(), i);
        say(TROUBLE[why]);
        sound.hint();
        sound.speak(TROUBLE[why]);
      },
      onNudge: (why) => say(TROUBLE[why]),
      onComplete: complete,
    });

    const bird = chick();
    const bubble = h('p', { class: 'bubble', 'aria-live': 'polite' });
    const steps = (['watch', 'trace', 'free'] as const).map((id) =>
      h('button', { class: 'step', onclick: () => (sound.tap(), begin(id)) }, { watch: 'みる', trace: 'なぞる', free: 'じぶんで' }[id]),
    );
    const buttons = h('div', { class: 'buttons' });
    const progress = h('nav', { class: plan.tabs ? 'tabs' : 'dots' });
    const el = h(
      'main',
      { class: 'practice' + (store.data.settings.leftHanded ? ' left' : '') },
      h('header', {}, backButton(plan.back), progress),
      pad.el,
      h('aside', {}, bubble, bird, h('div', { class: 'steps' }, ...steps), buttons),
    );

    function say(...lines: string[]): void {
      bubble.replaceChildren(...lines.map((l) => h('span', {}, l)));
    }

    function drawProgress(): void {
      progress.replaceChildren(
        ...plan.chars.map((c, i) => {
          const cls = (i === at ? 'now' : '') + (written.has(i) ? ' ok' : '');
          return plan.tabs
            ? h('button', { class: cls, 'aria-label': c, onclick: () => (sound.tap(), open(i)) }, glyph(c, 8))
            : h('i', { class: cls });
        }),
      );
      progress.querySelector('.now')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    }

    function open(i: number): void {
      at = i;
      el.classList.remove('hira', 'kata');
      el.classList.add(scriptOf(char()));
      drawProgress();
      begin(plan.start);
      sound.speak(readingOf(char()));
    }

    function begin(next: 'watch' | Step): void {
      timers.forEach(clearTimeout);
      timers.clear();
      showAward();
      step = next;
      steps.forEach((b, i) => b.setAttribute('aria-pressed', String((['watch', 'trace', 'free'] as const)[i] === next)));
      bird.classList.remove('hop');
      pad.load(char(), next === 'free' ? 'free' : 'trace', store.data.settings.level);
      buttons.replaceChildren(
        h('button', { class: 'big sub-main', onclick: () => (sound.tap(), void showDemo()) }, 'おてほんを みる'),
        h('button', { class: 'big soft', onclick: () => (sound.tap(), begin(step === 'watch' ? 'trace' : step)) }, 'もういちど'),
      );
      if (next === 'watch') void showDemo();
    }

    async function showDemo(): Promise<void> {
      say('よく みててね');
      const finished = await pad.demo();
      if (!alive || !finished) return;
      if (step === 'watch') {
        begin('trace');
        sound.speak('ゆびで なぞってね');
      } else say('さあ かいてみよう');
    }

    function complete(): void {
      const mine = step;
      written.add(at);
      const earned = store.recordClear(char());
      drawProgress();
      const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)]!;
      say(praise);
      bird.classList.add('hop');
      sound.success();
      confetti(el);
      later(500, () => sound.speak(`${readingOf(char())}。${praise}`));

      const last = at === plan.chars.length - 1;
      pending = earned;
      const forward = () => {
        sound.tap();
        if (showAward()) return;
        if (last) app.show(result(plan, written));
        else open(at + 1);
      };
      buttons.replaceChildren(
        h('button', { class: 'big main next', onclick: forward }, last ? 'できた！' : 'つぎの もじ'),
        mine === 'free'
          ? h('button', { class: 'big soft', onclick: () => (sound.tap(), begin('free')) }, 'もういちど')
          : h('button', { class: 'big soft', onclick: () => (sound.tap(), begin('free')) }, 'じぶんで かく'),
      );
      if (earned) later(1300, showAward);
    }

    function showAward(): boolean {
      if (!pending) return false;
      award(pending);
      pending = null;
      return true;
    }

    function award(id: string): void {
      const info = STICKERS.find((x) => x.id === id)!;
      const close = () => (sound.tap(), box.remove());
      const box = h(
        'div',
        { class: 'award', role: 'dialog', 'aria-label': 'シールを もらったよ' },
        h('div', { class: 'card' }, h('h2', {}, 'シールを もらったよ！'), stickerArt(id), h('p', {}, info.label), h('button', { class: 'big main', onclick: close }, 'やったー！')),
      );
      el.append(box);
      confetti(box, 50);
      sound.fanfare();
      sound.speak(`シールを もらったよ。${info.label}`);
    }

    open(0);
    return {
      el,
      back: plan.back,
      destroy: () => {
        alive = false;
        timers.forEach(clearTimeout);
        pad.stopDemo();
      },
    };
  };
