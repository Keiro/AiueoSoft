import { backButton, type App, type ScreenFactory } from '../../app.ts';
import { choicesFor } from '../../core/quiz.ts';
import { infoOf } from '../../data/info.ts';
import { directionHint, getKana } from '../../data/kana.ts';
import { KANJI_ROWS, kanjiInfo } from '../../data/kanji.ts';
import { readingOf, rowOf, scriptOf, SCRIPTS } from '../../data/rows.ts';
import { chick } from '../chick.ts';
import { h } from '../dom.ts';
import { glyph } from '../glyph.ts';
import { infoCard, introPanel, quizPanel } from '../reading.ts';
import { STICKERS, stickerArt } from '../stickers.ts';
import { WritingPad, type Step, type Trouble } from '../writingPad.ts';
import { badge, confetti, gem, type Mark } from './common.ts';
import { result, type Finish } from './result.ts';

export interface Practice extends Finish {
  start: 'watch' | Step;
  /** 上に文字を並べて、行き来できるようにする(ランダムでは次の文字を見せない) */
  tabs: boolean;
}

const TROUBLE: Record<Trouble, string> = {
  start: 'ここから だよ',
  reverse: 'はんたいむき だよ',
  order: 'さきに こっちだよ',
  lost: 'せんの うえを ゆっくりね',
  shape: 'もういちど かいてみよう',
  more: 'つづきを かいてね',
};
const PRAISE = ['よく できました', 'すごい！', 'じょうず！', 'やったね！', 'きれいに かけたね'];
/** 「じぶんで」で書けたときの、もう一段上のほめ言葉 */
const GRAND = ['じぶんで かけたね！', 'てんさい！', 'キラキラの じ だね！', 'おてほんみたい！', 'さいこう！'];

type Stage = 'watch' | Step | 'read';
const STAGES: Record<Stage, string> = { watch: 'みる', trace: 'なぞる', free: 'じぶんで', read: 'よむ' };
const ALL_KANJI = KANJI_ROWS.flatMap((r) => r.items);

export const practice =
  (plan: Practice): ScreenFactory =>
  (app: App) => {
    const { store, sound } = app;
    const written = new Map<number, Mark>();
    const timers = new Set<number>();
    let at = 0;
    let step: Stage = plan.start;
    let alive = true;
    /** もらったが、まだ見せていないシール */
    let pending: string[] = [];

    const later = (ms: number, f: () => void) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        f();
      }, ms);
      timers.add(id);
    };
    const char = () => plan.chars[at]!;
    const strokes = () => getKana(char()).strokes;
    const isLast = () => at === plan.chars.length - 1;
    const speak = (text: string) => sound.speak(text);

    const pad = new WritingPad({
      onWait: (i) => {
        if (step === 'watch' || step === 'read') return;
        say(`${i + 1}かくめ だよ`, step === 'trace' ? directionHint(strokes()[i]!.points) : 'じぶんで かいてみよう');
      },
      onStroke: () => sound.stroke(),
      onMiss: (i, why) => {
        store.recordMiss(char(), i);
        say(TROUBLE[why]);
        sound.hint();
        speak(TROUBLE[why]);
      },
      onNudge: (why) => {
        say(TROUBLE[why]);
        if (why === 'more') speak(TROUBLE[why]);
      },
      onComplete: complete,
    });

    const bird = chick();
    const bubble = h('p', { class: 'bubble', 'aria-live': 'polite' });
    const card = h('div', { class: 'card-slot' });
    const steps = h('div', { class: 'steps' });
    const buttons = h('div', { class: 'buttons' });
    const progress = h('nav', { class: plan.tabs ? 'tabs' : 'dots' });
    /** 書く場所。漢字の「みる」と「よむ」では、上に別の面を重ねる */
    const stage = h('div', { class: 'stage' }, pad.el);
    const el = h(
      'main',
      { class: 'practice' + (store.data.settings.leftHanded ? ' left' : '') },
      h('header', {}, backButton(plan.back), progress),
      stage,
      h('aside', {}, card, bubble, bird, steps, buttons),
    );

    function say(...lines: string[]): void {
      bubble.replaceChildren(...lines.map((l) => h('span', {}, l)));
    }

    function drawProgress(): void {
      progress.replaceChildren(
        ...plan.chars.map((c, i) => {
          const mark = written.get(i);
          const now = i === at ? 'now' : '';
          return plan.tabs
            ? h('button', { class: now, 'aria-label': c, onclick: () => (sound.tap(), open(i)) }, glyph(c, 8), mark && badge(mark))
            : h('i', { class: now + (mark ? ` ok ${mark}` : '') });
        }),
      );
      progress.querySelector('.now')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    }

    function drawSteps(): void {
      const names = (['watch', 'trace', 'free', 'read'] as const).filter((id) => id !== 'read' || kanjiInfo(char()));
      steps.style.setProperty('--n', String(names.length));
      steps.replaceChildren(
        ...names.map((id) =>
          h('button', { class: 'step', 'aria-pressed': String(id === step), onclick: () => (sound.tap(), begin(id)) }, STAGES[id]),
        ),
      );
    }

    function open(i: number): void {
      at = i;
      const info = infoOf(char());
      el.classList.remove(...SCRIPTS);
      el.classList.add(scriptOf(char()));
      el.classList.toggle('with-info', !!info);
      card.replaceChildren(...(info ? [infoCard(info, speak)] : []));
      drawProgress();
      begin(plan.start);
      speak(plan.start === 'watch' && kanjiInfo(char()) ? info!.say : readingOf(char()));
    }

    /** 書く場所に面を重ねる。null なら、書く場所に戻す */
    function cover(panel: HTMLElement | null): void {
      stage.replaceChildren(pad.el, ...(panel ? [panel] : []));
      el.classList.toggle('covered', !!panel);
    }

    function begin(next: Stage): void {
      timers.forEach(clearTimeout);
      timers.clear();
      showAward();
      step = next;
      drawSteps();
      bird.classList.remove('hop', 'crowned');
      cover(null);
      pad.load(char(), next === 'free' ? 'free' : 'trace', store.data.settings.level);
      if (next === 'read') return askReading();
      if (next === 'watch' && kanjiInfo(char())) return introduce();
      drawButtons();
      if (next === 'watch') void showDemo();
    }

    function drawButtons(): void {
      buttons.replaceChildren(
        h('button', { class: 'big sub-main', onclick: () => (sound.tap(), void showDemo()) }, 'おてほんを みる'),
        h('button', { class: 'big soft', onclick: () => (sound.tap(), begin(step === 'watch' ? 'trace' : step)) }, 'もういちど'),
      );
    }

    /** 漢字は、絵と読みとことばを見てから、書きかたに進む */
    function introduce(): void {
      const info = infoOf(char())!;
      cover(introPanel(char(), info, speak));
      say('なんて よむかな？', 'おすと よんでくれるよ');
      buttons.replaceChildren(
        h('button', {
          class: 'big main next',
          onclick: () => {
            sound.tap();
            cover(null);
            drawButtons();
            void showDemo();
          },
        }, 'かきかたを みる'),
        h('button', { class: 'big soft', onclick: () => speak(info.say) }, 'もういちど きく'),
      );
    }

    async function showDemo(): Promise<void> {
      say('よく みててね');
      const finished = await pad.demo();
      if (!alive || !finished) return;
      if (step === 'watch') {
        begin('trace');
        speak('ゆびで なぞってね');
      } else say('さあ かいてみよう');
    }

    function complete(): void {
      const free = step === 'free';
      const mine: Step = free ? 'free' : 'trace';
      if (free || !written.has(at)) written.set(at, free ? 'gem' : 'star');
      pending = [...pending, ...store.recordClear(char(), mine)];
      drawProgress();
      const words = free ? GRAND : PRAISE;
      const praise = words[Math.floor(Math.random() * words.length)]!;
      if (free) {
        say(praise, 'ほうせきを もらったよ');
        reward();
      } else {
        say(praise);
        sound.success();
        confetti(el);
      }
      bird.classList.add('hop');
      later(free ? 1000 : 500, () => speak(`${readingOf(char())}。${praise}`));

      buttons.replaceChildren(
        // 漢字は、書いたあとに読みを確かめる
        kanjiInfo(char())
          ? h('button', { class: 'big main next', onclick: () => (sound.tap(), begin('read')) }, 'よんでみる')
          : forwardButton(),
        free
          ? h('button', { class: 'big soft', onclick: () => (sound.tap(), begin('free')) }, 'もういちど')
          : h('button', { class: 'big soft to-free', onclick: () => (sound.tap(), begin('free')) }, gem(), 'じぶんで かく'),
      );
      if (pending.length) later(free ? 2200 : 1300, showAward);
    }

    /** 宝石が飛び出し、ひよこが王冠をかぶる */
    function reward(): void {
      bird.classList.add('crowned');
      sound.sparkle();
      confetti(el, 44, 'jewel');
      const pop = h('div', { class: 'gem-pop', 'aria-hidden': 'true' }, gem());
      stage.append(pop);
      later(1900, () => pop.remove());
    }

    /** soft: まだ答えていないときの、目立たないボタン */
    function forwardButton(look: 'main next' | 'soft' = 'main next'): HTMLElement {
      const last = isLast();
      return h('button', {
        class: `big ${look}`,
        onclick: () => {
          sound.tap();
          if (showAward()) return;
          if (last) app.show(result(plan, written));
          else open(at + 1);
        },
      }, last ? 'できた！' : 'つぎの もじ');
    }

    /** よむ: 漢字を見て、読みを3つから選ぶ */
    function askReading(): void {
      const target = kanjiInfo(char())!;
      const near = KANJI_ROWS.find((r) => r.id === rowOf(char())!.row.id)!.items;
      say('これは なんて よむ？');
      speak('これは なんて よむ？');
      buttons.replaceChildren(forwardButton('soft'));
      cover(
        quizPanel({
          kind: 'read',
          target,
          choices: choicesFor(target, near, ALL_KANJI),
          speak,
          onWrong: (k) => {
            say(`「${k.say}」は これじゃ ないよ`, 'もういちど えらんでね');
            sound.hint();
            speak(`${k.say}、じゃ ないよ`);
          },
          onRight: (first) => {
            bird.classList.add('hop');
            say('せいかい！', target.say);
            if (first) {
              store.recordRead(char());
              reward();
            } else {
              sound.success();
              confetti(el);
            }
            later(900, () => speak(`せいかい。${infoOf(char())!.say}`));
            buttons.replaceChildren(
              forwardButton(),
              h('button', { class: 'big soft to-free', onclick: () => (sound.tap(), begin('free')) }, gem(), 'じぶんで かく'),
            );
          },
        }),
      );
    }

    /** まだ見せていないシールを、1枚ずつ見せる */
    function showAward(): boolean {
      const id = pending.shift();
      if (!id) return false;
      award(id);
      return true;
    }

    function award(id: string): void {
      const { label, treasure } = STICKERS.find((x) => x.id === id)!;
      const title = treasure ? 'とくべつな シールを もらったよ！' : 'シールを もらったよ！';
      const close = () => {
        sound.tap();
        box.remove();
        showAward();
      };
      const box = h(
        'div',
        { class: treasure ? 'award grand' : 'award', role: 'dialog', 'aria-label': title },
        h('div', { class: 'card' }, h('h2', {}, title), h('div', { class: 'show' }, stickerArt(id)), h('p', {}, label), h('button', { class: 'big main', onclick: close }, 'やったー！')),
      );
      el.append(box);
      confetti(box, treasure ? 80 : 50, treasure ? 'jewel' : 'paper');
      if (treasure) sound.grand();
      else sound.fanfare();
      speak(`${title}${label}`);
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
