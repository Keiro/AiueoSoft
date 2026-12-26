import { ROWS, type Script } from '../data/rows.ts';
import { stickerId } from '../core/progress.ts';
import { art } from './dom.ts';

const INK = '#4b3b5a';

const face = (y = 0, dx = 11, mouth = `M46,${61 + y}q4,4 8,0`) => `
  <circle cx="${50 - dx}" cy="${52 + y}" r="3.6" fill="${INK}"/><circle cx="${50 + dx}" cy="${52 + y}" r="3.6" fill="${INK}"/>
  <circle cx="${51 - dx}" cy="${50.6 + y}" r="1.2" fill="#fff"/><circle cx="${51 + dx}" cy="${50.6 + y}" r="1.2" fill="#fff"/>
  <circle cx="${42 - dx}" cy="${59 + y}" r="4" fill="#ff9aa2" opacity=".75"/><circle cx="${58 + dx}" cy="${59 + y}" r="4" fill="#ff9aa2" opacity=".75"/>
  <path d="${mouth}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;

const muzzle = (fill: string) =>
  `<ellipse cx="50" cy="63" rx="13" ry="9.5" fill="${fill}"/><ellipse cx="50" cy="58.5" rx="4" ry="2.8" fill="${INK}"/>`;
const dogMouth = 'M44,65q3,3.5 6,0q3,3.5 6,0';

type Sticker = { label: string; inner: string };

const HIRA: Record<string, Sticker> = {
  a: {
    label: 'うさぎ',
    inner: `<ellipse cx="38" cy="27" rx="8" ry="20" fill="#fff"/><ellipse cx="62" cy="27" rx="8" ry="20" fill="#fff"/>
      <ellipse cx="38" cy="28" rx="3.6" ry="13" fill="#ffb8c6"/><ellipse cx="62" cy="28" rx="3.6" ry="13" fill="#ffb8c6"/>
      <ellipse cx="50" cy="58" rx="30" ry="26" fill="#fff"/>${face(4, 11, 'M45,67q2.5,3 5,0q2.5,3 5,0')}<path d="M47.5,62h5l-2.5,3z" fill="#ff7f97"/>`,
  },
  ka: {
    label: 'くま',
    inner: `<g fill="#b97a4b"><circle cx="28" cy="32" r="11"/><circle cx="72" cy="32" r="11"/></g><g fill="#f0c39a"><circle cx="28" cy="32" r="5.5"/><circle cx="72" cy="32" r="5.5"/></g>
      <ellipse cx="50" cy="55" rx="32" ry="29" fill="#b97a4b"/>${muzzle('#f5d9bd')}${face(0, 14, dogMouth)}`,
  },
  sa: {
    label: 'さる',
    inner: `<g fill="#f7cfa6" stroke="#a8683c" stroke-width="5"><circle cx="19" cy="54" r="9"/><circle cx="81" cy="54" r="9"/></g><ellipse cx="50" cy="53" rx="31" ry="30" fill="#a8683c"/>
      <path d="M50,40c-6,-8 -24,-4 -22,11c-4,20 12,27 22,27s26,-7 22,-27c2,-15 -16,-19 -22,-11z" fill="#f7cfa6"/>${face(2, 11)}`,
  },
  ta: {
    label: 'とら',
    inner: `<g fill="#ffa733"><circle cx="28" cy="33" r="10"/><circle cx="72" cy="33" r="10"/><ellipse cx="50" cy="55" rx="32" ry="28"/></g>
      <path d="M50,28v11M41,30l2,8M59,30l-2,8M19,50l9,2M19,59l9,0M81,50l-9,2M81,59l-9,0" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>${muzzle('#fff')}${face(0, 13, dogMouth)}`,
  },
  na: {
    label: 'ねこ',
    inner: `<path d="M21,48L23,20L44,32zM79,48L77,20L56,32z" fill="#9aa3b8" stroke="#9aa3b8" stroke-width="4" stroke-linejoin="round"/><path d="M26,36L27,26L35,31zM74,36L73,26L65,31z" fill="#ffc0cb"/>
      <ellipse cx="50" cy="56" rx="32" ry="27" fill="#9aa3b8"/><ellipse cx="50" cy="66" rx="14" ry="9" fill="#fff"/>${face(2, 13, 'M44,66q3,3.5 6,0q3,3.5 6,0')}<path d="M47.5,60h5l-2.5,3.4z" fill="#ff7f97"/>
      <path d="M8,58l14,2M8,68l14,-2M92,58l-14,2M92,68l-14,-2" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  ha: {
    label: 'ひよこ',
    inner: `<path d="M46,28q-5,-10 1,-14q2,5 4,7q3,-7 8,-6q-1,7 -7,13z" fill="#ffb52e"/><ellipse cx="50" cy="56" rx="32" ry="30" fill="#ffdd55"/>${face(-1, 13, 'M0,0')}<path d="M44,56h12l-6,7z" fill="#ff8a3c" stroke="#ff8a3c" stroke-width="2" stroke-linejoin="round"/>`,
  },
  ma: {
    label: 'まめしば',
    inner: `<path d="M22,46L25,19L45,32zM78,46L75,19L55,32z" fill="#d9924e" stroke="#d9924e" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="50" cy="55" rx="33" ry="28" fill="#d9924e"/><path d="M50,54c10,-6 26,-2 27,8c-5,15 -17,21 -27,21s-22,-6 -27,-21c1,-10 17,-14 27,-8z" fill="#fff6ea"/>
      <ellipse cx="38" cy="42" rx="3.5" ry="2.2" fill="#fff6ea"/><ellipse cx="62" cy="42" rx="3.5" ry="2.2" fill="#fff6ea"/>${face(0, 13, dogMouth)}<ellipse cx="50" cy="60" rx="4" ry="2.8" fill="${INK}"/>`,
  },
  ya: {
    label: 'やぎ',
    inner: `<path d="M36,32q-10,-6 -10,-19q11,3 17,15zM64,32q10,-6 10,-19q-11,3 -17,15z" fill="#d8b98a"/><path d="M24,46q-15,-2 -18,8q12,7 21,1zM76,46q15,-2 18,8q-12,7 -21,1z" fill="#eeeaf6"/>
      <ellipse cx="50" cy="54" rx="26" ry="28" fill="#fff"/><path d="M41,76q9,5 18,0q0,14 -9,21q-9,-7 -9,-21z" fill="#b9a6d6"/><ellipse cx="50" cy="69" rx="14" ry="9" fill="#ffe3e0"/>${face(-3, 12, 'M45,71q5,4 10,0')}`,
  },
  ra: {
    label: 'らいおん',
    inner: `<g fill="#e8862e">${Array.from({ length: 12 }, (_, i) => `<circle cx="${(50 + 30 * Math.cos((i * Math.PI) / 6)).toFixed(1)}" cy="${(53 + 30 * Math.sin((i * Math.PI) / 6)).toFixed(1)}" r="11"/>`).join('')}</g>
      <circle cx="50" cy="53" r="29" fill="#ffcf5a"/>${muzzle('#fff3cf')}${face(0, 12, dogMouth)}`,
  },
  wa: {
    label: 'わに',
    inner: `<g fill="#6cc36c"><circle cx="34" cy="34" r="12"/><circle cx="66" cy="34" r="12"/><ellipse cx="50" cy="52" rx="32" ry="22"/><rect x="14" y="52" width="72" height="28" rx="14"/></g>
      <circle cx="34" cy="33" r="7" fill="#fff"/><circle cx="66" cy="33" r="7" fill="#fff"/><circle cx="35" cy="34" r="3.8" fill="${INK}"/><circle cx="65" cy="34" r="3.8" fill="${INK}"/>
      <circle cx="44" cy="55" r="2" fill="#3f8f45"/><circle cx="56" cy="55" r="2" fill="#3f8f45"/><path d="M22,68q28,9 56,0" fill="none" stroke="#3f8f45" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M32,71l3,6l4,-5zM61,72l4,5l3,-6z" fill="#fff"/><circle cx="24" cy="60" r="4" fill="#ff9aa2"/><circle cx="76" cy="60" r="4" fill="#ff9aa2"/>`,
  },
};

const KATA: Record<string, Sticker> = {
  a: {
    label: 'アイス',
    inner: `<path d="M28,56L50,94L72,56z" fill="#e8b067" stroke="#e8b067" stroke-width="4" stroke-linejoin="round"/><path d="M36,62l20,22M64,62l-20,22" stroke="#c98d43" stroke-width="2.4"/>
      <path d="M22,56a28,30 0 0 1 56,0q-5,8 -11,1q-6,9 -12,1q-5,8 -11,0q-6,8 -11,-1q-6,6 -11,-1z" fill="#ffb3c7"/><circle cx="50" cy="20" r="7" fill="#f0506e"/>${face(-8, 11)}`,
  },
  ka: {
    label: 'カップケーキ',
    inner: `<path d="M26,58h48l-6,30h-36z" fill="#7cc7ec" stroke="#7cc7ec" stroke-width="4" stroke-linejoin="round"/><path d="M38,60l3,28M50,60v28M62,60l-3,28" stroke="#4fa8d6" stroke-width="2.6"/>
      <path d="M20,58q-4,-14 11,-16q0,-14 15,-15q5,-9 11,0q13,2 13,15q14,3 10,16z" fill="#fff0d6"/><path d="M50,24q-6,-8 0,-14q6,6 0,14z" fill="#f0506e"/>${face(-7, 11)}
      <g stroke-width="3" stroke-linecap="round"><path d="M34,40l3,2" stroke="#ff6f91"/><path d="M62,34l3,-2" stroke="#5cbf7a"/><path d="M45,33l3,1" stroke="#3ba3dc"/></g>`,
  },
  sa: {
    label: 'サクランボ',
    inner: `<path d="M32,58Q38,28 62,14Q66,38 69,56" fill="none" stroke="#5a9e4b" stroke-width="4" stroke-linecap="round"/><path d="M62,14q18,-6 24,8q-14,8 -24,-8z" fill="#6cc36c"/>
      <circle cx="31" cy="68" r="19" fill="#f0506e"/><circle cx="70" cy="68" r="19" fill="#e23d5e"/><g transform="translate(-6,28) scale(.74)">${face(0, 9)}</g><g transform="translate(33,28) scale(.74)">${face(0, 9)}</g>`,
  },
  ta: {
    label: 'タコ',
    inner: `<g fill="none" stroke="#f0705a" stroke-width="11" stroke-linecap="round"><path d="M32,66q-4,16 -18,14M43,70q0,14 -8,20M57,70q0,14 8,20M68,66q4,16 18,14"/></g><path d="M50,16c20,0 29,14 28,30c-1,18 -8,28 -28,28s-27,-10 -28,-28c-1,-16 8,-30 28,-30z" fill="#f0705a"/>
      ${face(-3, 11, 'M0,0')}<circle cx="50" cy="61" r="4.6" fill="#ffd0c6" stroke="${INK}" stroke-width="2.2"/><path d="M26,30q24,-10 48,0" stroke="#fff" stroke-width="6" fill="none"/>`,
  },
  na: {
    label: 'ナス',
    inner: `<path d="M50,26c12,0 28,20 28,40c0,16 -12,25 -28,25s-28,-9 -28,-25c0,-20 16,-40 28,-40z" fill="#7a5bc0"/><path d="M32,34q18,-18 36,0q-4,10 -9,2q-4,10 -9,1q-5,9 -9,-1q-5,8 -9,-2z" fill="#6cc36c"/><path d="M50,26q-2,-10 6,-15" stroke="#5a9e4b" stroke-width="6" stroke-linecap="round" fill="none"/>
      <g>${face(12, 11, 'M46,73q4,4 8,0').replaceAll(INK, '#fff')}</g>`,
  },
  ha: {
    label: 'ハンバーガー',
    inner: `<rect x="17" y="70" width="66" height="17" rx="8" fill="#e8a14f"/><rect x="15" y="60" width="70" height="12" rx="6" fill="#8a5230"/><path d="M13,58h74q-5,10 -12,2q-6,9 -13,0q-6,9 -12,0q-6,9 -13,0q-6,8 -12,0q-7,8 -12,-2z" fill="#6cc36c"/>
      <path d="M16,56q0,-34 34,-34t34,34q0,3 -3,3h-62q-3,0 -3,-3z" fill="#f0b25f"/><g fill="#fff3d6"><ellipse cx="38" cy="31" rx="3" ry="2"/><ellipse cx="52" cy="27" rx="3" ry="2"/><ellipse cx="65" cy="32" rx="3" ry="2"/></g>${face(-9, 12)}`,
  },
  ma: {
    label: 'マカロン',
    inner: `<path d="M16,46q0,-24 34,-24t34,24q0,6 -6,6h-56q-6,0 -6,-6z" fill="#ff9db5"/><path d="M16,68q0,18 34,18t34,-18q0,-6 -6,-6h-56q-6,0 -6,6z" fill="#ff9db5"/><rect x="18" y="50" width="64" height="14" rx="7" fill="#fff4e2"/>
      <path d="M18,50q4,5 8,0q4,5 8,0q4,5 8,0q4,5 8,0q4,5 8,0q4,5 8,0q4,5 8,0q4,5 8,0" fill="none" stroke="#f47f9d" stroke-width="3.4" stroke-linecap="round"/>${face(-14, 11)}`,
  },
  ya: {
    label: 'ヨット',
    inner: `<path d="M48,12v54h-32z" fill="#fff"/><path d="M54,22v44h26z" fill="#ffc93c"/><path d="M51,10v58" stroke="#a8683c" stroke-width="4" stroke-linecap="round"/><path d="M12,68h76q-6,22 -20,22h-36q-14,0 -20,-22z" fill="#f0705a"/>${face(25, 11, 'M46,84q4,3 8,0')}
      <path d="M4,94q8,-6 15,0t15,0t15,0t15,0t15,0t15,0" fill="none" stroke="#3ba3dc" stroke-width="4" stroke-linecap="round"/>`,
  },
  ra: {
    label: 'ロケット',
    inner: `<path d="M42,80h16l-8,17z" fill="#ffc93c" stroke="#ff9a3c" stroke-width="4" stroke-linejoin="round"/><path d="M32,56l-16,22l18,2zM68,56l16,22l-18,2z" fill="#3ba3dc" stroke="#3ba3dc" stroke-width="3" stroke-linejoin="round"/>
      <path d="M50,6c17,14 22,32 20,52l-6,22h-28l-6,-22c-2,-20 3,-38 20,-52z" fill="#fff"/><path d="M50,6c8,6 13,14 16,22h-32c3,-8 8,-16 16,-22z" fill="#f0506e"/>${face(-2, 9)}<path d="M36,73h28" stroke="#cfd6e4" stroke-width="4"/>`,
  },
  wa: {
    label: 'ワッフル',
    inner: `<rect x="16" y="20" width="68" height="66" rx="18" fill="#e0a04a"/><g fill="#f7cd84">${[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => `<rect x="${23 + c * 19}" y="${27 + r * 18.5}" width="16" height="15" rx="4"/>`)).join('')}</g>
      <path d="M36,16h28q6,0 4,6l-3,10q-15,8 -30,0l-3,-10q-2,-6 4,-6z" fill="#fff6c9"/><circle cx="50" cy="60" r="20" fill="#f7cd84"/>${face(6, 9)}`,
  },
};

export interface StickerInfo {
  id: string;
  label: string;
  color: string;
}

export const STICKERS: StickerInfo[] = (['hira', 'kata'] as Script[]).flatMap((script) =>
  ROWS.map((r) => ({
    id: stickerId(script, r.id),
    label: (script === 'hira' ? HIRA : KATA)[r.id]!.label,
    color: r.color,
  })),
);

export function stickerArt(id: string): SVGSVGElement {
  const [script, row] = id.split('-') as [Script, string];
  const { inner } = (script === 'hira' ? HIRA : KATA)[row]!;
  const { color } = ROWS.find((r) => r.id === row)!;
  return art(
    '-6 -6 112 112',
    `<circle cx="50" cy="50" r="54" fill="#fff"/><circle cx="50" cy="50" r="49" fill="${color}" opacity=".28"/><g transform="translate(9,8) scale(.82)">${inner}</g>`,
    'sticker',
  );
}
