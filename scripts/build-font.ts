// 画面で使う文字だけを抜き出したフォントを作る。文言を変えて新しい文字が増えたら実行する。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';
import { usedChars } from './used-chars.ts';

const SOURCE = 'https://raw.githubusercontent.com/google/fonts/main/ofl/mplusrounded1c/MPLUSRounded1c-Bold.ttf';
const root = new URL('../', import.meta.url);
const cache = new URL('.cache/', root);
const ttf = new URL('MPLUSRounded1c-Bold.ttf', cache);

if (!existsSync(ttf)) {
  mkdirSync(cache, { recursive: true });
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`フォントを取得できません: ${res.status}`);
  writeFileSync(ttf, Buffer.from(await res.arrayBuffer()));
}
const chars = usedChars();
const out = await subsetFont(readFileSync(ttf), chars, { targetFormat: 'woff2' });
writeFileSync(new URL('src/assets/fonts/MPLUSRounded1c-Bold.subset.woff2', root), out);
writeFileSync(new URL('src/assets/fonts/chars.txt', root), chars + '\n');
console.log(`${[...chars].length} 文字 / ${(out.length / 1024).toFixed(0)} KB`);
