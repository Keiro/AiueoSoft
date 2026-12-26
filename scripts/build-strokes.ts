// KanjiVG の SVG から画ごとの線を取り出し、自作のアルファベットと合わせて src/data/strokes.json を作る。
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const srcDir = new URL('data/kanjivg/', root);
// 形を調整した画だけを { "う": { "1": "M..." } } の形で上書きする
const overrides: Record<string, Record<string, string>> = JSON.parse(
  readFileSync(new URL('data/overrides.json', root), 'utf8'),
);

const out: Record<string, string[]> = {};
for (const file of readdirSync(srcDir).filter((f) => f.endsWith('.svg')).sort()) {
  const char = String.fromCodePoint(parseInt(file, 16));
  const svg = readFileSync(new URL(file, srcDir), 'utf8');
  const strokes = [...svg.matchAll(/<path id="[^"]*-s(\d+)"[^>]*? d="([^"]+)"/g)]
    .map((m) => ({ no: Number(m[1]), d: m[2]! }))
    .sort((a, b) => a.no - b.no);
  if (strokes.length === 0) throw new Error(`${file}: 線が見つかりません`);
  out[char] = strokes.map(({ no, d }) => overrides[char]?.[no] ?? d);
}

Object.assign(out, JSON.parse(readFileSync(new URL('data/alphabet.json', root), 'utf8')));

writeFileSync(new URL('src/data/strokes.json', root), JSON.stringify(out, null, 1) + '\n');
console.log(`${Object.keys(out).length} 文字を書き出しました`);
