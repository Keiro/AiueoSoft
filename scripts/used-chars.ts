import { readdirSync, readFileSync } from 'node:fs';

/** 画面に出る文字を、ソース(コメントを除く)と、かな全体から集める。 */
export function usedChars(): string {
  const root = new URL('../', import.meta.url);
  const set = new Set<string>();
  const src = new URL('src/', root);
  for (const f of readdirSync(src, { recursive: true, encoding: 'utf8' })) {
    if (!f.endsWith('.ts')) continue;
    const code = readFileSync(new URL(f, src), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|\s)\/\/.*$/gm, '');
    for (const c of code) if (c > '\u007f') set.add(c);
  }
  for (let c = 0x20; c < 0x7f; c++) set.add(String.fromCharCode(c));
  for (let c = 0x3041; c <= 0x3096; c++) set.add(String.fromCharCode(c));
  for (let c = 0x30a1; c <= 0x30fc; c++) set.add(String.fromCharCode(c));
  return [...set].sort().join('');
}
