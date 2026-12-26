// アプリのアイコン(SVG と PNG)を作る。
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('../', import.meta.url);
const strokes: Record<string, string[]> = JSON.parse(readFileSync(new URL('src/data/strokes.json', root), 'utf8'));
const icons = new URL('public/icons/', root);

const drawing = (scale: number) => `
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <g transform="translate(22 14) scale(3.75)" fill="none" stroke="#fff" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round">
      ${strokes['あ']!.map((d) => `<path d="${d}"/>`).join('')}
    </g>
    <g transform="translate(398 408) scale(1.08)">
      <path d="M-10,-58q-6,-16 4,-24q2,10 6,14q4,-12 14,-12q-2,12 -10,22z" fill="#ffb52e"/>
      <ellipse rx="70" ry="66" fill="#ffdd55" stroke="#fff" stroke-width="9"/>
      <circle cx="-23" cy="-12" r="8" fill="#4b3b5a"/><circle cx="23" cy="-12" r="8" fill="#4b3b5a"/>
      <circle cx="-20.500" cy="-15" r="2.8" fill="#fff"/><circle cx="25.500" cy="-15" r="2.8" fill="#fff"/>
      <path d="M-11,2h22l-11,13z" fill="#ff8a3c" stroke="#ff8a3c" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="-43" cy="8" r="10" fill="#ffa7a0"/><circle cx="43" cy="8" r="10" fill="#ffa7a0"/>
    </g>
  </g>`;
const svg = (radius: number, scale: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="#ff6f91"/>${drawing(scale)}</svg>`;

writeFileSync(new URL('icon.svg', icons), svg(112, 0.96));

const browser = await chromium.launch();
for (const [name, size, radius, scale] of [
  ['icon-192', 192, 112, 0.96],
  ['icon-512', 512, 112, 0.96],
  ['icon-maskable-512', 512, 0, 0.74],
  ['apple-touch-icon', 180, 0, 0.9],
] as const) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px}</style>${svg(radius, scale)}`);
  await page.screenshot({ path: new URL(`${name}.png`, icons).pathname, omitBackground: true });
}
await browser.close();
