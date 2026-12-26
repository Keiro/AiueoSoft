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
import { encourage, LOCKED, OPENED, partyPanel, picker, praiseFor, stampCount, untilLine } from '../party.ts';
import { STICKERS, stickerArt } from '../stickers.ts';
import { WritingPad, type Step, type Trouble } from '../writingPad.ts';
import { badge, confetti, gem, lock, type Mark } from './common.ts';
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
/** 「じぶんで」の途中、1画書けるたびのひとこと */
const GOING = ['いいね！', 'その ちょうし！', 'じょうず！', 'ばっちり！'];

type Stage = 'watch' | Step | 'read';
const STAGES: Record<Stage, string> = { watch: 'みる', trace: 'なぞる', free: 'じぶんで', read: 'よむ' };
const ORDER: readonly Stage[] = ['watch', 'trace', 'free', 'read'];
const START_WORDS: Partial<Record<Stage, string>> = { trace: 'ゆびで なぞってね', free: 'じぶんで かいてみよう！' };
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
    /** 漢字の絵と読みを見せていて、まだ書きかたを見せていない */
    let introducing = false;
    /** 今の「じぶんで」でつまずいた回数と、つづけて「じぶんで」で書けた回数 */
    let misses = 0;
    let streak = 0;
    const pick = picker();

    const later = (ms: number, f: () => void) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        f();
      }, ms);
      timers.add(id);
    };
    const char = () => plan.chars[at]!;
    const strokes = () => getKana(char()).strokes;
    /** 「じぶんで」は、その文字を「なぞる」で一度書けるまで選べない */
    const locked = () => !store.isCleared(char());
    const isLast = () => at === plan.chars.length - 1;
    const speak = (text: string) => sound.speak(text);

    const pad = new WritingPad({
      onWait: (i) => {
        if (step === 'watch' || step === 'read') return;
        if (step === 'trace') return say(`${i + 1}かくめ だよ`, directionHint(strokes()[i]!.points));
        if (i === 0) return say('1かくめ だよ', 'じぶんで かいてみよう');
        say(pick(GOING), i === strokes().length - 1 ? 'さいごの 1かく だよ！' : `${i + 1}かくめ だよ`);
      },
      onStroke: () => sound.stroke(),
      onMiss: (i, why, attempt) => {
        store.recordMiss(char(), i);
        if (step !== 'free') {
          say(TROUBLE[why]);
          sound.hint();
          speak(TROUBLE[why]);
          return;
        }
        misses++;
        const lines = encourage({ why, ...attempt }, pick);
        say(...lines);
        sound.cheerUp();
        speak(lines.join('、'));
        bird.classList.add('cheer');
        later(2600, () => bird.classList.remove('cheer'));
      },
      onNudge: (why) => {
        if (why !== 'more') return say(TROUBLE[why]);
        say(pick(GOING), TROUBLE.more);
        speak(TROUBLE.more);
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
      const names = ORDER.filter((id) => id !== 'read' || kanjiInfo(char()));
      steps.style.setProperty('--n', String(names.length));
      steps.replaceChildren(
        ...names.map((id) => {
          const shut = id === 'free' && locked();
          return h(
            'button',
            // disabled にすると押しても何も起きず、理由が伝わらないので、押せるままにして声で知らせる
            { class: `step ${id}${shut ? ' locked' : ''}`, 'aria-pressed': String(id === step), 'aria-disabled': String(shut), onclick: () => (sound.tap(), shut ? refuse() : begin(id)) },
            STAGES[id],
            id === 'free' && (shut ? lock() : gem()),
          );
        }),
      );
    }

    /** まだ「じぶんで」に進めないことを伝え、「なぞる」に誘う */
    function refuse(): void {
      say(...LOCKED);
      speak(LOCKED.join('、'));
      const trace = steps.querySelector('.trace')!;
      trace.classList.remove('here');
      later(20, () => trace.classList.add('here'));
    }

    function open(i: number): void {
      if (written.get(at) !== 'gem') streak = 0;
      at = i;
      const info = infoOf(char());
      el.classList.remove(...SCRIPTS);
      el.classList.add(scriptOf(char()));
      el.classList.toggle('with-info', !!info);
      card.replaceChildren(...(info ? [infoCard(info, speak)] : []));
      drawProgress();
      begin(plan.start === 'free' && locked() ? 'trace' : plan.start);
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
      misses = 0;
      introducing = false;
      bird.classList.remove('hop', 'crowned', 'cheer');
      el.classList.remove('fever');
      cover(null);
      pad.load(char(), next === 'free' ? 'free' : 'trace', store.data.settings.level);
      if (next === 'read') return askReading();
      if (next === 'watch' && kanjiInfo(char())) return introduce();
      drawButtons();
      if (next === 'watch') void showDemo();
    }

    /** ボタンはいつも「つぎに すすむ」と「もういちど」の2つだけ。ready: 進むころあいなら光らせる */
    function drawButtons(ready = false): void {
      buttons.replaceChildren(
        h('button', { class: ready ? 'big main next' : 'big main', onclick: forward }, 'つぎに すすむ'),
        h('button', { class: 'big soft', onclick: again }, 'もういちど'),
      );
    }

    /** みる → なぞる → じぶんで →(漢字は よむ →)次の文字、の順に進む */
    function forward(): void {
      sound.tap();
      if (showAward()) return;
      if (introducing) {
        introducing = false;
        cover(null);
        drawButtons();
        void showDemo();
        return;
      }
      // ランダムでは、おうちの人が決めた段階(と、漢字の よむ)だけを通る
      const route = ORDER.filter((id) => (id === 'read' ? kanjiInfo(char()) : plan.start === 'watch' || id === plan.start));
      const next = route.find((id) => ORDER.indexOf(id) > ORDER.indexOf(step));
      if (next === 'free' && locked()) return refuse();
      if (next) {
        begin(next);
        const words = START_WORDS[next];
        if (words) speak(words);
      } else if (isLast()) app.show(result(plan, written));
      else open(at + 1);
    }

    function again(): void {
      sound.tap();
      begin(step);
      if (introducing) speak(infoOf(char())!.say);
    }

    /** 漢字は、絵と読みとことばを見てから、書きかたに進む */
    function introduce(): void {
      introducing = true;
      cover(introPanel(char(), infoOf(char())!, speak));
      say('なんて よむかな？', 'おすと よんでくれるよ');
      drawButtons(true);
    }

    async function showDemo(): Promise<void> {
      say('よく みててね');
      const finished = await pad.demo();
      if (!alive || !finished) return;
      if (step === 'watch') {
        begin('trace');
        speak(START_WORDS.trace!);
      } else say('さあ かいてみよう');
    }

    function complete(): void {
      const free = step === 'free';
      if (free || !written.has(at)) written.set(at, free ? 'gem' : 'star');
      const first = free && !store.isMastered(char());
      const opened = locked();
      const earned = store.recordClear(char(), free ? 'free' : 'trace');
      pending = [...pending, ...earned];
      drawProgress();
      if (free) {
        streak++;
        celebrate(praiseFor({ first, misses, streak }, pick), earned);
      } else {
        const praise = pick(PRAISE);
        const lines = opened ? [praise, OPENED] : [praise];
        say(...lines);
        if (opened) {
          drawSteps();
          steps.querySelector('.free')!.classList.add('opened');
        }
        sound.success();
        confetti(el);
        later(500, () => speak([readingOf(char()), ...lines].join('。')));
      }
      bird.classList.add('hop');
      drawButtons(true);
      if (pending.length) later(free ? 3000 : 1300, showAward);
    }

    /** 「じぶんで」で書けたときの、大きなお祝い */
    function celebrate({ shout, line }: { shout: string; line: string }, earned: string[]): void {
      const left = store.untilMilestone;
      const full = earned.some((id) => STICKERS.find((x) => x.id === id)?.kind === 'milestone');
      say(line, untilLine(left, full));
      const party = partyPanel(shout, full ? 10 : stampCount(store));
      stage.append(party);
      el.classList.add('fever');
      bird.classList.add('crowned');
      sound.sparkle();
      sound.applause();
      confetti(el, 70, 'jewel');
      later(700, () => confetti(el, 40, 'jewel'));
      later(900, () => sound.speak(`${readingOf(char())}！ ${shout} ${line}`, 'happy'));
      // お祝いのあとは、書いた字とお手本をゆっくり見比べられるようにする
      later(3600, () => {
        party.classList.add('calm');
        el.classList.remove('fever');
      });
    }

    /** 漢字を1回で読めたとき */
    function reward(): void {
      bird.classList.add('crowned');
      sound.sparkle();
      confetti(el, 44, 'jewel');
      const pop = h('div', { class: 'gem-pop', 'aria-hidden': 'true' }, gem());
      stage.append(pop);
      later(1900, () => pop.remove());
    }

    /** よむ: 漢字を見て、読みを3つから選ぶ */
    function askReading(): void {
      const target = kanjiInfo(char())!;
      const near = KANJI_ROWS.find((r) => r.id === rowOf(char())!.row.id)!.items;
      say('これは なんて よむ？');
      speak('これは なんて よむ？');
      drawButtons();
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
            drawButtons(true);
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
      const { label, kind } = STICKERS.find((x) => x.id === id)!;
      const grand = kind !== 'friend';
      const title = {
        friend: 'シールを もらったよ！',
        treasure: 'とくべつな シールを もらったよ！',
        milestone: `じぶんで ${id.replace('free-', '')}かい できた！ ごほうびシールだよ！`,
      }[kind];
      const close = () => {
        sound.tap();
        box.remove();
        showAward();
      };
      const box = h(
        'div',
        { class: grand ? `award grand ${kind}` : 'award', role: 'dialog', 'aria-label': title },
        h('div', { class: 'card' }, h('h2', {}, title), h('div', { class: 'show' }, stickerArt(id)), h('p', {}, label), h('button', { class: 'big main', onclick: close }, 'やったー！')),
      );
      el.append(box);
      confetti(box, grand ? 80 : 50, grand ? 'jewel' : 'paper');
      if (grand) sound.grand();
      else sound.fanfare();
      if (kind === 'milestone') sound.applause(2.6);
      sound.speak(`${title}${label}`, grand ? 'happy' : 'plain');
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
