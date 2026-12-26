import { Sound } from './audio/sound.ts';
import { Store } from './core/progress.ts';
import type { Script } from './data/rows.ts';
import { h } from './ui/dom.ts';

export interface Screen {
  el: HTMLElement;
  /** 端末の「戻る」と、画面の戻るボタンの行き先。ホームでは null */
  back: (() => void) | null;
  /** 表示したときに読みあげる言葉 */
  say?: string;
  destroy?: () => void;
}

export type ScreenFactory = (app: App) => Screen;

function openStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export class App {
  readonly store = new Store(openStorage());
  readonly sound = new Sound(() => this.store.data.settings);
  private current: Screen | null = null;
  private readonly root: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    window.addEventListener('popstate', () => {
      const back = this.current?.back;
      if (back) back();
    });
  }

  show(factory: ScreenFactory): void {
    this.current?.destroy?.();
    this.sound.hush();
    const screen = factory(this);
    this.current = screen;
    this.root.replaceChildren(screen.el);
    screen.el.classList.add('screen');
    // Android の「戻る」でアプリが閉じないよう、ホーム以外では履歴を1つ積んでおく
    if (screen.back && history.state !== 'inner') history.pushState('inner', '');
    if (screen.say) this.sound.speak(screen.say);
  }

  get script(): Script {
    return this.store.data.script;
  }

  setScript(script: Script): void {
    this.store.data.script = script;
    this.store.save();
  }
}

export const backButton = (go: () => void) =>
  h(
    'button',
    { class: 'round back', 'aria-label': 'もどる', onclick: go },
    h('span', { class: 'chevron' }),
  );
