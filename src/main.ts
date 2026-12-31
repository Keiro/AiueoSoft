import './styles/main.css';
import { App } from './app.ts';
import { home } from './ui/screens/home.ts';

const app = new App(document.getElementById('app')!);

document.addEventListener('pointerdown', () => app.sound.unlock(), { capture: true });
document.addEventListener('pointerup', () => app.sound.unlock(), { capture: true });
// 長押しメニューと、2本指での拡大を止める。入力欄では、コピーと貼りつけに要るので止めない
document.addEventListener('contextmenu', (e) => {
  if (!(e.target instanceof Element && e.target.closest('input, textarea'))) e.preventDefault();
});
document.addEventListener('gesturestart', (e) => e.preventDefault());

// 記録が自動で消されにくくなるよう頼んでおく
void navigator.storage?.persist?.().catch(() => false);

// Android アプリの「戻る」(MainActivity.java)から呼ばれる
if (import.meta.env.MODE === 'app') Object.assign(window, { goBack: () => app.goBack() });

app.show(home);
app.sound.preload();
