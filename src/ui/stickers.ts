import { MILESTONES, milestoneId, stickerId, treasureId } from '../core/progress.ts';
import { COURSES, type Script } from '../data/rows.ts';
import { art } from './dom.ts';
import { MILESTONE_ART } from './milestones.ts';
import { TREASURES } from './treasures.ts';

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

/** 濁音と半濁音の行 */
const HIRA_DAKU: Record<string, Sticker> = {
  ga: {
    label: 'がちょう',
    inner: `<path d="M42,92v-8M58,92v-8" stroke="#ff9a3c" stroke-width="6" stroke-linecap="round"/><path d="M34,30c-8,30 -22,24 -22,40c0,14 16,20 36,20c26,0 42,-8 44,-36c-10,8 -16,8 -24,2c-10,-6 -14,2 -14,-24z" fill="#fff"/><path d="M50,66q16,10 28,-4" fill="none" stroke="#dfe3ec" stroke-width="5" stroke-linecap="round"/><circle cx="44" cy="26" r="17" fill="#fff"/><path d="M29,24l-21,5q8,9 21,6z" fill="#ff9a3c"/><circle cx="38" cy="22" r="3.800" fill="${INK}"/><circle cx="39.200" cy="20.800" r="1.300" fill="#fff"/><circle cx="43" cy="31" r="4" fill="#ff9aa2" opacity=".8"/>`,
  },
  za: {
    label: 'ざりがに',
    inner: `<path d="M34,54q-16,-4 -18,-18M66,54q16,-4 18,-18" stroke="#d93a2b" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M20,40c-16,-2 -18,-22 -6,-30l3,14l10,-10c6,12 2,24 -7,26zM80,40c16,-2 18,-22 6,-30l-3,14l-10,-10c-6,12 -2,24 7,26z" fill="#f0503c"/><path d="M30,64l-12,6M31,72l-10,10M70,64l12,6M69,72l10,10" stroke="#d93a2b" stroke-width="4" stroke-linecap="round"/><path d="M50,30c16,0 21,14 20,28c-1,12 -6,20 -10,24h-20c-4,-4 -9,-12 -10,-24c-1,-14 4,-28 20,-28z" fill="#f0503c"/><path d="M36,80h28l8,12q-22,8 -44,0z" fill="#d93a2b"/><path d="M36,68q14,6 28,0M38,76q12,5 24,0" stroke="#d93a2b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M44,32q-4,-16 -14,-22M56,32q4,-16 14,-22" stroke="#d93a2b" stroke-width="2.500" fill="none" stroke-linecap="round"/>${face(-3, 8)}`,
  },
  da: {
    label: 'だちょう',
    inner: `<path d="M44,80l-4,14M60,80l4,14" stroke="#f2b8a8" stroke-width="5" stroke-linecap="round"/><ellipse cx="54" cy="66" rx="30" ry="20" fill="#5a4a66"/><path d="M80,58q18,-6 14,10q-8,8 -18,4z" fill="#fff"/><path d="M40,70q14,12 32,2" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/><path d="M34,60q-10,-14 -4,-34" stroke="#f7cfc0" stroke-width="10" fill="none" stroke-linecap="round"/><ellipse cx="30" cy="20" rx="15" ry="12" fill="#f7cfc0"/><path d="M17,19l-13,4q6,7 15,4z" fill="#ff9a3c"/><path d="M28,9q0,-6 4,-7M34,9q3,-5 7,-4" stroke="#5a4a66" stroke-width="2.500" stroke-linecap="round" fill="none"/><circle cx="26" cy="18" r="3.800" fill="${INK}"/><circle cx="27.200" cy="16.800" r="1.300" fill="#fff"/><circle cx="33" cy="24" r="3.500" fill="#ff9aa2"/>`,
  },
  ba: {
    label: 'ばった',
    inner: `<path d="M62,58L78,24L92,84" stroke="#4f9f3c" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M40,72l-8,16M52,74l-2,14" stroke="#4f9f3c" stroke-width="5" stroke-linecap="round"/><path d="M10,52c0,-16 18,-22 34,-16c22,8 40,20 48,36c-24,8 -52,6 -66,0c-10,-4 -16,-10 -16,-20z" fill="#8bd05c"/><path d="M44,42c18,4 36,16 46,30c-18,0 -36,-6 -46,-30z" fill="#6cb846"/><path d="M22,36q-4,-20 -16,-24M30,34q2,-18 -4,-26" stroke="#4f9f3c" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="24" cy="48" r="7" fill="#fff"/><circle cx="23" cy="49" r="4" fill="${INK}"/><circle cx="24.300" cy="47.600" r="1.400" fill="#fff"/><path d="M14,60q6,5 12,2" stroke="${INK}" stroke-width="2.400" fill="none" stroke-linecap="round"/><circle cx="34" cy="58" r="4" fill="#ff9aa2" opacity=".8"/>`,
  },
  pa: {
    label: 'ぱんだ',
    inner: `<g fill="${INK}"><circle cx="24" cy="24" r="13"/><circle cx="76" cy="24" r="13"/></g><ellipse cx="50" cy="54" rx="38" ry="35" fill="#fff"/><ellipse cx="34" cy="50" rx="10" ry="12" transform="rotate(25 34 50)" fill="${INK}"/><ellipse cx="66" cy="50" rx="10" ry="12" transform="rotate(-25 66 50)" fill="${INK}"/><circle cx="36" cy="49" r="4" fill="#fff"/><circle cx="64" cy="49" r="4" fill="#fff"/><ellipse cx="50" cy="62" rx="5" ry="3.500" fill="${INK}"/><path d="M43,69q3.500,4 7,0q3.500,4 7,0" stroke="${INK}" stroke-width="2.400" fill="none" stroke-linecap="round"/><circle cx="24" cy="66" r="5.500" fill="#ff9aa2" opacity=".7"/><circle cx="76" cy="66" r="5.500" fill="#ff9aa2" opacity=".7"/>`,
  },
};

const KATA_DAKU: Record<string, Sticker> = {
  ga: {
    label: 'ガーベラ',
    inner: `<path d="M50,62v32" stroke="#5cbf7a" stroke-width="6" stroke-linecap="round"/><path d="M50,86q-18,2 -22,-12q18,-4 22,12z" fill="#6cc36c"/><g fill="#ff7fa8">${Array.from({ length: 12 }, (_, i) => `<ellipse cx="50" cy="16" rx="8" ry="15" transform="rotate(${i * 30} 50 42)"/>`).join('')}</g><circle cx="50" cy="42" r="19" fill="#ffd84d"/><g transform="translate(10,-10) scale(.8)">${face(6, 10)}</g>`,
  },
  za: {
    label: 'ザクロ',
    inner: `<path d="M38,22l-4,-14l10,6l6,-9l6,9l10,-6l-4,14z" fill="#d9486a" stroke="#d9486a" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="56" r="37" fill="#e8557a"/><path d="M52,30c18,-2 30,10 30,28c-14,6 -30,-6 -30,-28z" fill="#fff0e0"/><g fill="#c41e4f">${[[59, 36], [67, 38], [74, 45], [62, 45], [70, 51], [78, 54]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.700"/>`).join('')}</g><g transform="translate(-12,12)">${face(2, 9)}</g>`,
  },
  da: {
    label: 'ダンプカー',
    inner: `<path d="M6,26h52l6,32h-50z" fill="#ffc93c"/><path d="M6,26h52" stroke="#dda51f" stroke-width="6" stroke-linecap="round"/><path d="M20,34v18M34,34v18M48,34v18" stroke="#dda51f" stroke-width="4" stroke-linecap="round"/><path d="M12,24q10,-14 20,-6q10,-10 20,6z" fill="#a8683c"/><path d="M64,36h16q6,0 9,6l5,12v16h-30z" fill="#3ba3dc"/><path d="M71,42h9l6,12h-15z" fill="#e3f3fb"/><rect x="8" y="60" width="86" height="12" rx="5" fill="#6b7a90"/><g fill="${INK}"><circle cx="26" cy="76" r="13"/><circle cx="76" cy="76" r="13"/></g><circle cx="26" cy="76" r="5" fill="#fff"/><circle cx="76" cy="76" r="5" fill="#fff"/>`,
  },
  ba: {
    label: 'バナナ',
    inner: `<path d="M70,8l8,2l2,12c12,34 -10,66 -50,68q-18,0 -20,-8q0,-6 10,-8c26,-6 42,-26 46,-54z" fill="#ffdd4d"/><path d="M70,8l8,2l2,12l-12,0z" fill="#a8683c"/><path d="M10,82q0,-5 8,-7l4,14q-10,0 -12,-7z" fill="#a8683c"/><path d="M74,26c4,30 -16,54 -46,58" fill="none" stroke="#f0b92a" stroke-width="4" stroke-linecap="round"/><g transform="translate(8,4) rotate(-14 50 50)">${face(6, 9)}</g>`,
  },
  pa: {
    label: 'パイナップル',
    inner: `<path d="M50,34q-26,-6 -30,-24q16,0 24,10q-2,-14 6,-18q8,4 6,18q8,-10 24,-10q-4,18 -30,24z" fill="#5cbf7a"/><ellipse cx="50" cy="63" rx="27" ry="32" fill="#ffc33c"/><path d="M30,44l38,44M24,60l30,34M44,33l33,38M70,44l-38,44M76,60l-30,34M56,33l-33,38" stroke="#e89a1a" stroke-width="2.500" stroke-linecap="round"/><ellipse cx="50" cy="63" rx="17" ry="13" fill="#ffd978"/>${face(3, 9)}`,
  },
};

const UPPER: Record<string, Sticker> = {
  ae: {
    label: 'りんご',
    inner: `<path d="M50,30c-9,-9 -34,-6 -34,22c0,22 16,38 26,38c4,0 5,-2 8,-2s4,2 8,2c10,0 26,-16 26,-38c0,-28 -25,-31 -34,-22z" fill="#f0506e"/><path d="M50,30q-1,-12 5,-18" stroke="#a8683c" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M55,20q12,-12 24,-4q-10,13 -24,4z" fill="#6cc36c"/>${face(6, 12)}`,
  },
  fj: {
    label: 'おさかな',
    inner: `<path d="M72,54l22,-19q5,19 0,38z" fill="#ff9a3c" stroke="#ff9a3c" stroke-width="4" stroke-linejoin="round"/><ellipse cx="44" cy="54" rx="37" ry="27" fill="#ffb25c"/><path d="M38,28q12,-14 24,2z" fill="#ff9a3c"/><path d="M58,36q9,18 0,36" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
      <circle cx="26" cy="48" r="4.4" fill="${INK}"/><circle cx="27.500" cy="46.500" r="1.500" fill="#fff"/><path d="M16,60q6,6 12,2" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><circle cx="35" cy="58" r="4.500" fill="#ff8f8f"/>`,
  },
  ko: {
    label: 'レモン',
    inner: `<path d="M12,58q4,-5 8,-10c10,-24 50,-26 62,-1q3,6 8,7q-3,6 -8,10c-12,24 -50,24 -61,1q-4,-5 -9,-7z" fill="#ffdf4d"/><path d="M50,30q-4,-14 12,-18q6,12 -12,18z" fill="#6cc36c"/>${face(4, 12)}`,
  },
  pt: {
    label: 'ペンギン',
    inner: `<ellipse cx="50" cy="54" rx="31" ry="37" fill="#4d6fa8"/><path d="M20,52q-13,12 -8,26q12,-4 13,-16zM80,52q13,12 8,26q-12,-4 -13,-16z" fill="#4d6fa8"/><path d="M50,42c-6,-9 -22,-6 -22,9c0,26 10,38 22,38s22,-12 22,-38c0,-15 -16,-18 -22,-9z" fill="#fff"/><path d="M36,91h10M54,91h10" stroke="#ff9a3c" stroke-width="7" stroke-linecap="round"/>${face(0, 11, 'M0,0')}<path d="M44,57h12l-6,7z" fill="#ff9a3c" stroke="#ff9a3c" stroke-width="2" stroke-linejoin="round"/>`,
  },
  uz: {
    label: 'しまうま',
    inner: `<path d="M28,34q-8,-14 0,-22q11,6 12,18zM72,34q8,-14 0,-22q-11,6 -12,18z" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M50,14q9,8 6,24h-12q-3,-16 6,-24z" fill="${INK}"/><path d="M50,28c18,0 27,12 26,28c-1,20 -12,34 -26,34s-25,-14 -26,-34c-1,-16 8,-28 26,-28z" fill="#fff"/><path d="M26,44l12,3M25,56l9,1M74,44l-12,3M75,56l-9,1M42,31l3,9M58,31l-3,9" stroke="${INK}" stroke-width="4.500" stroke-linecap="round"/><ellipse cx="50" cy="76" rx="18" ry="13" fill="#8f86a3"/><circle cx="43" cy="73" r="2" fill="${INK}"/><circle cx="57" cy="73" r="2" fill="${INK}"/><path d="M44,81q6,5 12,0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="39" cy="54" r="3.800" fill="${INK}"/><circle cx="61" cy="54" r="3.800" fill="${INK}"/>`,
  },
};

const LOWER: Record<string, Sticker> = {
  ae: {
    label: 'くるま',
    inner: `<path d="M24,50l8,-19q2,-5 8,-5h22q5,0 8,4l12,20z" fill="#8fd0f2"/><path d="M52,28v20" stroke="#fff" stroke-width="4"/><rect x="9" y="47" width="82" height="28" rx="12" fill="#f0506e"/><g fill="${INK}"><circle cx="29" cy="76" r="11"/><circle cx="71" cy="76" r="11"/></g><circle cx="29" cy="76" r="4.500" fill="#fff"/><circle cx="71" cy="76" r="4.500" fill="#fff"/><g transform="translate(0,4)">${face(0, 11)}</g>`,
  },
  fj: {
    label: 'ぶどう',
    inner: `<path d="M50,26q0,-12 8,-16" stroke="#a8683c" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M48,24q-22,-14 -28,4q14,12 28,-4z" fill="#6cc36c"/><g fill="#8f6bd6">${[[30, 36], [50, 34], [70, 36], [40, 53], [60, 53], [50, 71]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13.500"/>`).join('')}</g><g fill="#b79bf0">${[[26, 31], [46, 29], [66, 31]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.500"/>`).join('')}</g><g>${face(0, 10).replaceAll(INK, '#fff')}</g>`,
  },
  ko: {
    label: 'おつきさま',
    inner: `<path d="M62,12a40,40 0 1 0 24,58a34,34 0 0 1 -24,-58z" fill="#ffd84d"/><g transform="translate(-14,4)">${face(4, 9)}</g><path d="M80,22l3,7l7,1l-5,5l1,7l-6,-3l-6,3l1,-7l-5,-5l7,-1z" fill="#ffb52e"/>`,
  },
  pt: {
    label: 'おひさま',
    inner: `<g stroke="#ff9a3c" stroke-width="8" stroke-linecap="round">${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5; return `<path d="M${(50 + 33 * Math.cos(a)).toFixed(1)},${(52 + 33 * Math.sin(a)).toFixed(1)}L${(50 + 42 * Math.cos(a)).toFixed(1)},${(52 + 42 * Math.sin(a)).toFixed(1)}"/>`; }).join('')}</g><circle cx="50" cy="52" r="28" fill="#ffc93c"/>${face(-1, 11)}`,
  },
  uz: {
    label: 'くじら',
    inner: `<path d="M46,24q-2,-12 -14,-12M46,24q2,-12 14,-12" stroke="#7cc7ec" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M10,60c0,-24 20,-32 38,-32c22,0 28,18 36,16q-4,-12 2,-18q4,6 10,6q-1,14 -8,20c-2,20 -16,34 -40,34c-24,0 -38,-10 -38,-26z" fill="#4f9fd6"/><path d="M12,68q18,10 44,2q-6,16 -20,16q-18,-2 -24,-18z" fill="#e3f3fb"/><circle cx="30" cy="54" r="4" fill="${INK}"/><circle cx="31.400" cy="52.600" r="1.400" fill="#fff"/><circle cx="38" cy="61" r="4.500" fill="#ff9aa2" opacity=".8"/><path d="M14,64q6,3 10,1" stroke="${INK}" stroke-width="2.400" stroke-linecap="round" fill="none"/>`,
  },
};

const KANJI: Record<string, Sticker> = {
  n1: {
    label: 'てんとうむし',
    inner: `<path d="M38,24q-4,-12 -12,-12M62,24q4,-12 12,-12" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="50" cy="32" r="18" fill="${INK}"/><circle cx="50" cy="60" r="32" fill="#f0506e"/><path d="M50,28v64" stroke="${INK}" stroke-width="4"/><g fill="${INK}"><circle cx="33" cy="50" r="5.500"/><circle cx="67" cy="50" r="5.500"/><circle cx="31" cy="69" r="5.500"/><circle cx="69" cy="69" r="5.500"/><circle cx="41" cy="82" r="4"/><circle cx="59" cy="82" r="4"/></g><g fill="#fff"><circle cx="43" cy="25" r="4"/><circle cx="57" cy="25" r="4"/></g><g fill="${INK}"><circle cx="43.500" cy="25.500" r="2"/><circle cx="56.500" cy="25.500" r="2"/></g>`,
  },
  n2: {
    label: 'ちょうちょ',
    inner: `<g fill="#ffa7c4"><ellipse cx="28" cy="36" rx="22" ry="20" transform="rotate(25 28 36)"/><ellipse cx="72" cy="36" rx="22" ry="20" transform="rotate(-25 72 36)"/></g><g fill="#ffc93c"><ellipse cx="32" cy="68" rx="17" ry="16"/><ellipse cx="68" cy="68" rx="17" ry="16"/></g><g fill="#fff" opacity=".75"><circle cx="25" cy="35" r="8"/><circle cx="75" cy="35" r="8"/><circle cx="31" cy="69" r="6"/><circle cx="69" cy="69" r="6"/></g><path d="M47,24q-3,-12 -12,-14M53,24q3,-12 12,-14" stroke="${INK}" stroke-width="3" stroke-linecap="round" fill="none"/><rect x="44" y="34" width="12" height="52" rx="6" fill="#a8683c"/><circle cx="50" cy="32" r="13" fill="#ffe3c2"/><g transform="translate(20,0) scale(.6)">${face(0, 9)}</g>`,
  },
  week: {
    label: 'きんぎょ',
    inner: `<path d="M66,54q18,-26 28,-14q2,12 -10,14q12,4 8,18q-14,8 -26,-18z" fill="#ff8f6b"/><ellipse cx="42" cy="54" rx="32" ry="25" fill="#f0503c"/><path d="M34,30q12,-16 26,2zM40,76q4,14 18,12q0,-10 -8,-14z" fill="#ff8f6b"/><path d="M52,40q8,14 0,28" stroke="#ff8f6b" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="26" cy="49" r="6.500" fill="#fff"/><circle cx="25.500" cy="49.500" r="3.800" fill="${INK}"/><path d="M13,61q6,5 11,1" stroke="${INK}" stroke-width="2.400" stroke-linecap="round" fill="none"/><g fill="none" stroke="#7cc7ec" stroke-width="3"><circle cx="12" cy="30" r="5"/><circle cx="22" cy="17" r="3.500"/></g>`,
  },
  nature: {
    label: 'ふじさん',
    inner: `<circle cx="76" cy="24" r="12" fill="#f0506e"/><path d="M6,86L38,28q12,-7 24,0L94,86z" fill="#5a8fd6" stroke="#5a8fd6" stroke-width="4" stroke-linejoin="round"/><path d="M38,28q12,-7 24,0l10,18l-8,7l-7,-7l-7,9l-7,-9l-7,7l-8,-7z" fill="#fff"/>${face(17, 11, 'M46,78q4,4 8,0')}`,
  },
  body: {
    label: 'ゆきだるま',
    inner: `<circle cx="50" cy="68" r="26" fill="#fff"/><circle cx="50" cy="36" r="20" fill="#fff"/><path d="M34,20h32l-4,-14h-24z" fill="#f0506e"/><path d="M29,21h42" stroke="#c93a56" stroke-width="5" stroke-linecap="round"/><path d="M32,50q18,9 36,0l0,7q-18,9 -36,0z" fill="#3ba3dc"/><path d="M60,56l5,16l8,-3l-5,-15z" fill="#3ba3dc"/><path d="M25,66l-15,-9M75,66l15,-9" stroke="#a8683c" stroke-width="4" stroke-linecap="round"/><g transform="translate(10,-5) scale(.8)">${face(0, 9)}</g><g fill="${INK}"><circle cx="50" cy="72" r="2.500"/><circle cx="50" cy="82" r="2.500"/></g>`,
  },
  size: {
    label: 'ぞう',
    inner: `<ellipse cx="21" cy="48" rx="17" ry="22" fill="#8fb6d9"/><ellipse cx="79" cy="48" rx="17" ry="22" fill="#8fb6d9"/><ellipse cx="21" cy="49" rx="10" ry="14" fill="#ffc4cf"/><ellipse cx="79" cy="49" rx="10" ry="14" fill="#ffc4cf"/><ellipse cx="50" cy="46" rx="27" ry="29" fill="#a8c8e6"/><path d="M50,54v24q0,12 12,10" fill="none" stroke="#a8c8e6" stroke-width="15" stroke-linecap="round"/><path d="M44,66h12M44,74h12" stroke="#7fa6c9" stroke-width="2.400" stroke-linecap="round"/>${face(-5, 13, 'M0,0')}`,
  },
  life: {
    label: 'かめ',
    inner: `<g fill="#9fdc8c"><circle cx="22" cy="80" r="9"/><circle cx="66" cy="80" r="9"/><circle cx="80" cy="50" r="16"/><path d="M6,72l12,-6v10z"/></g><path d="M10,74a35,38 0 0 1 70,0q0,5 -5,5h-60q-5,0 -5,-5z" fill="#4f9f5c"/><path d="M45,38l13,10l-5,15h-16l-5,-15zM32,48l-15,6M58,48l14,6M37,63l-8,14M53,63l8,14" fill="none" stroke="#9fdc8c" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round"/><circle cx="76" cy="47" r="3" fill="${INK}"/><circle cx="87" cy="47" r="3" fill="${INK}"/><path d="M78,55q3.500,3 7,0" stroke="${INK}" stroke-width="2.200" stroke-linecap="round" fill="none"/><circle cx="72" cy="54" r="3" fill="#ff9aa2"/><circle cx="91" cy="54" r="3" fill="#ff9aa2"/>`,
  },
  color: {
    label: 'にじ',
    inner: `<g fill="none" stroke-width="7.500">${['#f0506e', '#ff9a3c', '#ffd84d', '#6cc36c', '#3ba3dc', '#9b7be0'].map((c, i) => `<path d="M${10 + i * 7},74a${40 - i * 7},${44 - i * 7} 0 0 1 ${80 - i * 14},0" stroke="${c}"/>`).join('')}</g><g fill="#fff"><circle cx="14" cy="76" r="12"/><circle cx="29" cy="72" r="13"/><circle cx="41" cy="79" r="9"/><circle cx="61" cy="79" r="9"/><circle cx="72" cy="72" r="13"/><circle cx="87" cy="76" r="12"/></g><g transform="translate(-6,34) scale(.7)">${face(0, 8)}</g><g transform="translate(37,34) scale(.7)">${face(0, 8)}</g>`,
  },
};

/** friend: なぞって行をそろえた / treasure: じぶんで行をそろえた / milestone: じぶんで 書ける文字が10増えるごと */
export type StickerKind = 'friend' | 'treasure' | 'milestone';

export interface StickerInfo {
  id: string;
  /** milestone は、どのコースの「じぶんで」でも数えるので null */
  script: Script | null;
  kind: StickerKind;
  label: string;
}

const FRIENDS: Record<Script, Record<string, Sticker>> = { hira: { ...HIRA, ...HIRA_DAKU }, kata: { ...KATA, ...KATA_DAKU }, upper: UPPER, lower: LOWER, kanji: KANJI };
const drawings = new Map<string, { inner: string; color: string; kind: StickerKind; chars?: number }>();

export const STICKERS: StickerInfo[] = [
  ...COURSES.flatMap(({ id: script, rows }) => [
    ...rows.map((r) => {
      const id = stickerId(script, r.id);
      const { label, inner } = FRIENDS[script][r.id]!;
      drawings.set(id, { inner, color: r.color, kind: 'friend' });
      return { id, script, kind: 'friend' as const, label };
    }),
    ...rows.map((r, i) => {
      const id = treasureId(script, r.id);
      const { label, inner, color } = TREASURES[script][i]!;
      drawings.set(id, { inner, color, kind: 'treasure' });
      return { id, script, kind: 'treasure' as const, label };
    }),
  ]),
  ...MILESTONES.map((chars, i) => {
    const id = milestoneId(chars);
    const { label, inner, color } = MILESTONE_ART[i]!;
    drawings.set(id, { inner, color, kind: 'milestone', chars });
    return { id, script: null, kind: 'milestone' as const, label };
  }),
];

const SPARKLE = 'M0,-9Q1,-1 9,0Q1,1 0,9Q-1,1 -9,0Q-1,-1 0,-9z';
const RAINBOW = ['#ff6f91', '#ff9a3c', '#ffd84d', '#6cc36c', '#3ba3dc', '#9b7be0'];
const sparkles = `<g class="sparkles" fill="#fff" stroke="#ffc93c" stroke-width="1"><path transform="translate(14,24)" d="${SPARKLE}"/><path transform="translate(88,30) scale(.75)" d="${SPARKLE}"/><path transform="translate(84,80) scale(.9)" d="${SPARKLE}"/></g>`;

export function stickerArt(id: string): SVGSVGElement {
  const { inner, color, kind, chars } = drawings.get(id)!;
  if (kind === 'friend') {
    return art(
      '-6 -6 112 112',
      `<circle cx="50" cy="50" r="54" fill="#fff"/><circle cx="50" cy="50" r="49" fill="${color}" opacity=".28"/><g transform="translate(9,8) scale(.82)">${inner}</g>`,
      'sticker',
    );
  }
  if (kind === 'treasure') {
    // 特別なシールは、金のふちと、きらめき
    return art(
      '-6 -6 112 112',
      `<circle cx="50" cy="50" r="55" fill="#ffc93c"/><circle cx="50" cy="50" r="55" fill="none" stroke="#fff3b8" stroke-width="2.500" stroke-dasharray="26 20" stroke-linecap="round"/><circle cx="50" cy="50" r="49.500" fill="#fff"/><circle cx="50" cy="50" r="49.500" fill="${color}" opacity=".32"/><g transform="translate(8,7) scale(.84)">${inner}</g>${sparkles}`,
      'sticker treasure',
    );
  }
  // 10文字ごとのごほうびは、虹色の花の形のふちと、文字の数のリボン
  const petals = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return `<circle cx="${(50 + 45 * Math.cos(a)).toFixed(1)}" cy="${(50 + 45 * Math.sin(a)).toFixed(1)}" r="11.500" fill="${RAINBOW[i % 6]}"/>`;
  }).join('');
  return art(
    '-8 -8 116 116',
    `${petals}<circle cx="50" cy="50" r="46.500" fill="#fff"/><circle cx="50" cy="50" r="44" fill="${color}" opacity=".45"/><g transform="translate(11,6) scale(.78)">${inner}</g>
     <path d="M12,83l-8,18l14,-4zM88,83l8,18l-14,-4z" fill="#c22f6e"/><path d="M12,82q38,12 76,0v17q-38,12 -76,0z" fill="#ee5a90" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><text x="50" y="102" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${chars}もじ</text>${sparkles}`,
    'sticker milestone',
  );
}
