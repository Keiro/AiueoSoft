import { isSmallCircle } from '../core/geometry.ts';
import { getKana, type Stroke } from '../data/kana.ts';
import { s } from './dom.ts';

/** 濁点と半濁点は、太いとつぶれるので細くする */
export function strokeWidth(stroke: Stroke, base: number): number {
  const length = stroke.points.length - 1;
  return length < 14 || isSmallCircle(stroke.points, length) ? base * 0.5 : base;
}

/** フォントではなく、書き順データから文字を描く(手書きの形とそろえるため)。 */
export function glyph(char: string, width = 8): SVGSVGElement {
  return s(
    'svg',
    { viewBox: '0 0 109 109', class: 'glyph', role: 'img', 'aria-label': char },
    ...getKana(char).strokes.map((st) => s('path', { d: st.d, 'stroke-width': strokeWidth(st, width) })),
  );
}
