import { backButton, type App, type Screen } from '../../app.ts';
import type { Settings } from '../../core/progress.ts';
import { getKana, isNameChar } from '../../data/kana.ts';
import { COURSES, allChars, type Script } from '../../data/rows.ts';
import { h } from '../dom.ts';
import { glyph } from '../glyph.ts';
import { gem } from './common.ts';
import { home } from './home.ts';

const NAME_MAX = 12;

export function parents(app: App): Screen {
  const { store } = app;
  const back = () => app.show(home);

  function choice<K extends keyof Settings>(label: string, key: K, options: [Settings[K], string][], note?: string) {
    const buttons = options.map(([value, text]) =>
      h('button', {
        class: 'opt',
        onclick: () => {
          store.data.settings[key] = value;
          store.save();
          show();
          app.sound.tap();
        },
      }, text),
    );
    const show = () =>
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(store.data.settings[key] === options[i]![0])));
    show();
    return h('div', { class: 'setting' }, h('div', {}, h('strong', {}, label), note ? h('small', {}, note) : null), h('div', { class: 'opts', role: 'group', 'aria-label': label }, ...buttons));
  }

  const nameNote = h('small', { 'aria-live': 'polite' });
  const nameInput = h('input', {
    type: 'text',
    id: 'child-name',
    value: store.data.name,
    maxlength: NAME_MAX,
    placeholder: 'やまだ はなこ',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    oninput: checkName,
  });
  function checkName(): void {
    const name = nameInput.value.normalize('NFKC').replace(/\s+/g, ' ').trim();
    const bad = [...name].filter((c) => c !== ' ' && !isNameChar(c));
    nameNote.className = bad.length ? 'warn' : '';
    if (bad.length) {
      nameNote.textContent = `「${bad.join('')}」は練習できない文字です。ひらがなかカタカナで入れてください。`;
      return;
    }
    nameNote.textContent = `「なまえを かく」で練習する文字です。${NAME_MAX}文字まで。この機器の中だけに保存します。`;
    if (store.data.name === name) return;
    store.data.name = name;
    store.save();
  }
  checkName();

  const detail = h('p', { class: 'detail', 'aria-live': 'polite' });
  const tables = h('div', {});
  function drawRecords(): void {
    detail.textContent = '文字を押すと、くわしい記録が出ます。';
    const table = (title: string, script: Script) =>
      h('div', { class: 'record' }, h('h4', {}, title), h('div', { class: 'grid' }, ...allChars(script).map((c) => {
        const r = store.data.kana[c];
        const misses = r?.misses.reduce((a, b) => a + b, 0) ?? 0;
        const state = !r?.plays ? '' : misses / r.plays >= 0.5 ? ' weak' : ' good';
        return h('button', { class: `rec${state}`, 'aria-label': `${c} ${r?.plays ?? 0}回${r?.frees ? ` じぶんで${r.frees}回` : ''}`, onclick: () => {
          const where = r?.misses.map((n, i) => (n ? `${i + 1}画目 ${n}回` : '')).filter(Boolean).join('、');
          detail.textContent = `「${c}」(${getKana(c).strokes.length}画) 書けた回数: ${r?.plays ?? 0}回(うち じぶんで ${r?.frees ?? 0}回)${script === 'kanji' ? ` / 1回で読めた: ${r?.reads ?? 0}回` : ''} / つまずき: ${where || 'なし'}`;
        } }, glyph(c, 7), h('small', {}, String(r?.plays ?? 0)), r?.frees ? gem() : null);
      })));
    tables.replaceChildren(...COURSES.map((c) => table(c.label, c.id)));
  }
  drawRecords();

  let armed = false;
  const erase = h('button', { class: 'opt danger', onclick: () => {
    if (!armed) {
      armed = true;
      erase.textContent = 'もう一度押すと消えます';
      return;
    }
    armed = false;
    store.clearProgress();
    drawRecords();
    erase.textContent = '消しました';
  } }, '記録とシールと宝石を消す');

  const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

  return {
    el: h(
      'main',
      { class: 'parents' },
      h('header', {}, backButton(back), h('h2', {}, 'おうちのひと')),
      installed ? null : h('p', { class: 'tip' }, 'ホーム画面(Macでは Dock)に追加すると、通信なしで全画面で使えます。iPadでは記録が引き継がれないため、練習を始める前に追加してください。'),
      h('section', {}, h('h3', {}, '名前'), h('label', { class: 'name', for: 'child-name' }, 'お子さんの名前(ひらがな・カタカナ)'), nameInput, nameNote),
      h('section', {}, h('h3', {}, '設定'),
        choice('はんていのきびしさ', 'level', [['gentle', 'もっとやさしい'], ['easy', 'やさしい'], ['normal', 'ふつう'], ['strict', 'しっかり']], '年長くらいまでは「やさしい」、小学生は「ふつう」が目安です。「じぶんで」がなかなか合格にならないときは「もっとやさしい」にしてください'),
        choice('ランダムの問題数', 'count', [[5, '5問'], [10, '10問']]),
        choice('ランダムの出しかた', 'randomStep', [['trace', 'なぞる'], ['free', 'じぶんで']], '「じぶんで」にしても、まだ「なぞる」で書けていない文字は「なぞる」から始まります'),
        choice('読みあげ', 'voice', [[true, 'オン'], [false, 'オフ']]),
        choice('効果音', 'sound', [[true, 'オン'], [false, 'オフ']]),
        choice('ボタンの位置', 'leftHanded', [[false, '右'], [true, '左(左利き用)']])),
      h('section', {}, h('h3', {}, '記録'), h('p', { class: 'legend' }, h('i', { class: 'good' }), 'すらすら書けた', h('i', { class: 'weak' }), 'つまずきが多い', h('i', {}), 'これから', gem(), 'じぶんで書けた'), detail, tables, erase),
      h('section', { class: 'credit' }, h('h3', {}, 'このソフトについて'),
        h('p', {}, '書き順データ: ', h('a', { href: 'https://kanjivg.tagaini.net/', target: '_blank', rel: 'noopener' }, 'KanjiVG'), ' © Ulrich Apel、', h('a', { href: 'https://creativecommons.org/licenses/by-sa/3.0/', target: '_blank', rel: 'noopener' }, 'CC BY-SA 3.0'), '。ひらがな・カタカナ・漢字について、画ごとの線を取り出して加工しています。'),
        h('p', {}, 'フォント: M PLUS Rounded 1c(SIL Open Font License 1.1)'),
        h('p', {}, '記録と名前はこの機器の中だけに保存し、外へ送りません。文字の形は教科書によって少し違うことがあります。アルファベットの形と書き順はこのソフト用に作ったもので、学校や教材によって違うことがあります。')),
    ),
    back,
  };
}
