import { isSmallCircle } from '../core/geometry.ts';
import { getKana, type Kana } from '../data/kana.ts';
import { scriptOf } from '../data/rows.ts';
import { s } from './dom.ts';

/** 画の多い漢字や、小さく書く小文字は、線がつぶれないように細くする */
function scaleOf({ char, strokes }: Kana): number {
  const script = scriptOf(char);
  if (script === 'kanji') return strokes.length >= 6 ? 0.68 : 0.82;
  return script === 'lower' ? 0.8 : script === 'upper' ? 0.9 : 1;
}

export function strokeWidth(kana: Kana, i: number, base: number): number {
  const { points } = kana.strokes[i]!;
  const length = points.length - 1;
  const width = base * scaleOf(kana);
  if (length < 8) return width * 1.35; // i の点
  // 濁点と半濁点は、太いとつぶれるので細くする
  if (scaleOf(kana) === 1 && (length < 14 || isSmallCircle(points, length))) return width * 0.5;
  return width;
}

/** フォントではなく、書き順データから文字を描く(手書きの形とそろえるため)。 */
export function glyph(char: string, width = 8): SVGSVGElement {
  const kana = getKana(char);
  return s(
    'svg',
    { viewBox: '0 0 109 109', class: 'glyph', role: 'img', 'aria-label': char },
    ...kana.strokes.map((st, i) => s('path', { d: st.d, 'stroke-width': strokeWidth(kana, i, width) })),
  );
}
