import './styles/main.css';
import { App } from './app.ts';
import { home } from './ui/screens/home.ts';

const app = new App(document.getElementById('app')!);

document.addEventListener('pointerdown', () => app.sound.unlock(), { capture: true });
document.addEventListener('pointerup', () => app.sound.unlock(), { capture: true });
// 長押しメニューと、2本指での拡大を止める
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// 記録が自動で消されにくくなるよう頼んでおく
void navigator.storage?.persist?.().catch(() => false);

app.show(home);
