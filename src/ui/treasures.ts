import type { Script } from '../data/rows.ts';

/** 「じぶんで」で行をそろえるともらえる、プリンセスと宝石の絵。すべてこのソフト用に描いたもの。 */
export interface Treasure {
  label: string;
  color: string;
  inner: string;
}

const INK = '#4b3b5a';
const GOLD = '#ffc93c';

export const star = (x: number, y: number, r: number, fill: string) =>
  `<polygon fill="${fill}" points="${Array.from({ length: 10 }, (_, i) => {
    const d = i % 2 ? r * 0.48 : r;
    return `${(x + d * Math.sin((i * Math.PI) / 5)).toFixed(1)},${(y - d * Math.cos((i * Math.PI) / 5)).toFixed(1)}`;
  }).join(' ')}"/>`;
export const flower = (x: number, y: number, r: number, fill: string, core = GOLD) =>
  `<g fill="${fill}">${Array.from({ length: 5 }, (_, i) => `<circle cx="${(x + r * 0.62 * Math.sin((i * Math.PI) / 2.5)).toFixed(1)}" cy="${(y - r * 0.62 * Math.cos((i * Math.PI) / 2.5)).toFixed(1)}" r="${(r * 0.5).toFixed(1)}"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="${(r * 0.36).toFixed(1)}" fill="${core}"/>`;
export const heart = (x: number, y: number, r: number, fill: string) =>
  `<path transform="translate(${x},${y}) scale(${r / 10})" d="M0,9C-14,-1 -8,-11 0,-4C8,-11 14,-1 0,9z" fill="${fill}"/>`;
const snow = (x: number, y: number, r: number, color: string) =>
  `<g transform="translate(${x},${y})" stroke="${color}" stroke-width="${r * 0.28}" stroke-linecap="round">${[0, 60, 120].map((a) => `<path transform="rotate(${a})" d="M0,${-r}V${r}"/>`).join('')}</g>`;
const moon = (x: number, y: number, r: number, fill: string) =>
  `<path transform="translate(${x},${y}) scale(${r / 10})" d="M3,-10a10,10 0 1 0 7,14a9,9 0 0 1 -7,-14z" fill="${fill}"/>`;

const faceOn = (y: number) => `
  <g fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"><path d="M37.500,${y - 1.500}l-3,-2M62.500,${y - 1.500}l3,-2"/></g>
  <ellipse cx="41" cy="${y + 1}" rx="3.200" ry="4" fill="${INK}"/><ellipse cx="59" cy="${y + 1}" rx="3.200" ry="4" fill="${INK}"/>
  <circle cx="42.200" cy="${y - 0.600}" r="1.300" fill="#fff"/><circle cx="60.200" cy="${y - 0.600}" r="1.300" fill="#fff"/>
  <circle cx="35.500" cy="${y + 8}" r="3.600" fill="#ff9aa2" opacity=".7"/><circle cx="64.500" cy="${y + 8}" r="3.600" fill="#ff9aa2" opacity=".7"/>
  <path d="M46.500,${y + 8.500}q3.500,3.800 7,0" fill="none" stroke="#d9546e" stroke-width="2" stroke-linecap="round"/>`;

const TIARA = (gem: string) =>
  `<path d="M35,21l-2,-13l9,7l8,-11l8,11l9,-7l-2,13q-15,-5 -30,0z" fill="${GOLD}" stroke="#eba91f" stroke-width="1.500" stroke-linejoin="round"/><circle cx="50" cy="14" r="3" fill="${gem}"/><circle cx="33" cy="8" r="2" fill="${gem}"/><circle cx="67" cy="8" r="2" fill="${gem}"/>`;

type Hair = 'long' | 'buns' | 'twin' | 'bob' | 'wavy' | 'braid';

const HAIR: Record<Hair, (c: string) => string> = {
  long: (c) => `<path d="M26,42q0,-27 24,-27t24,27v32q-6,7 -13,3h-22q-7,4 -13,-3z" fill="${c}"/>`,
  wavy: (c) => `<path d="M26,42q0,-27 24,-27t24,27q8,8 2,16q7,9 -1,17q-7,7 -14,1h-22q-7,6 -14,-1q-8,-8 -1,-17q-6,-8 2,-16z" fill="${c}"/>`,
  bob: (c) => `<path d="M25,42q0,-27 25,-27t25,27v14q-3,8 -12,6h-26q-9,2 -12,-6z" fill="${c}"/>`,
  buns: (c) => `<circle cx="27" cy="22" r="10" fill="${c}"/><circle cx="73" cy="22" r="10" fill="${c}"/><path d="M27,42q0,-27 23,-27t23,27v10h-46z" fill="${c}"/>`,
  twin: (c) => `<path d="M28,34q-20,2 -17,26q1,14 9,18q8,-6 8,-20zM72,34q20,2 17,26q-1,14 -9,18q-8,-6 -8,-20z" fill="${c}"/><path d="M27,42q0,-27 23,-27t23,27v10h-46z" fill="${c}"/>`,
  braid: (c) => `<path d="M27,42q0,-27 23,-27t23,27v12h-46z" fill="${c}"/><g fill="${c}"><circle cx="75" cy="56" r="8"/><circle cx="78" cy="67" r="7"/><circle cx="79" cy="77" r="6"/></g>`,
};

interface Look {
  label: string;
  color: string;
  skin?: string;
  hair: string;
  style: Hair;
  dress: string;
  trim: string;
  gem: string;
  motif: string;
  /** 後ろに描くもの(羽など) */
  behind?: string;
  /** ふつうのドレスのかわり(しっぽなど) */
  lower?: string;
  /** かんむりのかわり */
  crown?: string;
}

const gown = (dress: string, trim: string) =>
  `<path d="M50,60q-13,0 -15,9q-3,14 -22,27q37,9 74,0q-19,-13 -22,-27q-2,-9 -15,-9z" fill="${dress}"/>
    <path d="M13,96q6,-8 12.300,0q6.200,-8 12.400,0q6.200,-8 12.300,0q6.200,-8 12.400,0q6.200,-8 12.300,0q6.200,-8 12.300,0" fill="none" stroke="${trim}" stroke-width="4" stroke-linecap="round"/>`;

export const princess = ({ label, color, skin = '#ffe6d4', hair, style, dress, trim, gem, motif, behind = '', lower, crown }: Look): Treasure => ({
  label,
  color,
  inner: `${behind}${HAIR[style](hair)}${lower ?? gown(dress, trim)}
    <circle cx="34" cy="67" r="7" fill="${trim}"/><circle cx="66" cy="67" r="7" fill="${trim}"/>
    <path d="M44,57h12v6q-6,5 -12,0z" fill="${skin}"/><path d="M41,64q9,8 18,0" fill="none" stroke="${trim}" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="68.500" r="2.600" fill="${gem}"/>
    <circle cx="50" cy="40" r="20.500" fill="${skin}"/>
    <path d="M29.500,40q-2,-23 20.500,-23t20.500,23q-7,-3 -10,-11q-9,8 -21,7q-6,0 -10,4z" fill="${hair}"/>
    ${faceOn(42)}${crown ?? TIARA(gem)}${motif}`,
});

const kimono = ({ label, color, hair, dress, trim, gem, motif }: Omit<Look, 'style'>): Treasure => ({
  label,
  color,
  inner: `<path d="M25,40q0,-26 25,-26t25,26v42q-7,5 -13,1h-24q-6,4 -13,-1z" fill="${hair}"/>
    <path d="M37,60L12,74l7,17l14,-5v12h34v-12l14,5l7,-17L63,60z" fill="${dress}" stroke="${dress}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M12,74l7,17M88,74l-7,17" stroke="${trim}" stroke-width="4" stroke-linecap="round"/>
    <path d="M44,57h12v5l-6,8l-6,-8z" fill="#ffe6d4"/><path d="M41,60l12,14M59,60l-12,14" stroke="#fff" stroke-width="3.600" stroke-linecap="round"/>
    <rect x="33" y="74" width="34" height="12" rx="2" fill="${trim}"/><path d="M33,80h34" stroke="${gem}" stroke-width="2.600"/><circle cx="50" cy="80" r="3" fill="${GOLD}"/>
    <circle cx="50" cy="40" r="20.500" fill="#ffe6d4"/>
    <path d="M29.500,46v-8q0,-21 20.500,-21t20.500,21v8q-4,-2 -4.500,-10h-32q-0.500,8 -4.500,10z" fill="${hair}"/>
    ${faceOn(43)}${motif}<path d="M71,28v10M75,27v9" stroke="${gem}" stroke-width="1.800" stroke-linecap="round"/>`,
});

/** 上から見た形のふちと、中の面で、カットした宝石を描く */
function cut(points: [number, number][], base: string, light: string, dark: string): string {
  const cx = points.reduce((a, p) => a + p[0], 0) / points.length;
  const cy = points.reduce((a, p) => a + p[1], 0) / points.length;
  const inner = points.map(([x, y]) => [cx + (x - cx) * 0.54, cy + (y - cy) * 0.54] as const);
  const poly = (p: readonly (readonly [number, number])[], fill: string, extra = '') =>
    `<polygon points="${p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" fill="${fill}" ${extra}/>`;
  const n = points.length;
  return (
    poly(points, base, `stroke="${dark}" stroke-width="4" stroke-linejoin="round"`) +
    points
      .map((p, i) => {
        const j = (i + 1) % n;
        // 左上から光が当たっているように塗り分ける
        const mx = (p[0] + points[j]![0]) / 2 - cx;
        const my = (p[1] + points[j]![1]) / 2 - cy;
        const lit = (-mx - my) / Math.hypot(mx, my);
        return poly([p, points[j]!, inner[j]!, inner[i]!], lit > 0.5 ? light : lit < -0.5 ? dark : base, `stroke="#fff" stroke-opacity=".45" stroke-width="1"`);
      })
      .join('') +
    poly(inner, light, 'opacity=".8"') +
    `<path d="M${cx - 13},${cy - 3}q2,-9 11,-11" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/>`
  );
}

const ring = (n: number, rx: number, ry: number, turn = 0, cy = 52): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + turn;
    return [50 + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });

export const jewel = (label: string, color: string, inner: string): Treasure => ({ label, color, inner });

const HIRA: Treasure[] = [
  princess({ label: 'さくらの プリンセス', color: '#ffb3cd', hair: '#8a5230', style: 'long', dress: '#ff8fb3', trim: '#ffd3e2', gem: '#f0506e', motif: flower(50, 84, 9, '#fff') }),
  princess({ label: 'おひさまの プリンセス', color: '#ffd98a', hair: '#f2b33d', style: 'wavy', dress: '#ffb52e', trim: '#fff0b8', gem: '#ff6f4d', motif: star(50, 84, 9, '#fff') }),
  princess({ label: 'ひまわりの プリンセス', color: '#ffe680', skin: '#e8b98f', hair: '#4a342c', style: 'braid', dress: '#ffd23c', trim: '#7cc46a', gem: '#3f9e5d', motif: flower(50, 84, 9, '#ff9a3c', '#8a5230') }),
  princess({ label: 'もりの プリンセス', color: '#b4e6b8', hair: '#b5592a', style: 'twin', dress: '#5cbf7a', trim: '#d9f5cf', gem: '#ffc93c', motif: heart(50, 84, 8, '#fff') }),
  princess({ label: 'うみの プリンセス', color: '#9fe3dc', hair: '#e2574c', style: 'wavy', dress: '#2fb3a3', trim: '#bdf0ea', gem: '#3ba3dc', motif: `<path d="M42,88q8,-16 16,0zM50,79v9M46,81l2,7M54,81l-2,7" fill="#fff" stroke="#9fe3dc" stroke-width="1.200"/>` }),
  princess({ label: 'ゆきの プリンセス', color: '#bfe4fb', hair: '#f4e3a8', style: 'braid', dress: '#6cbcf0', trim: '#fff', gem: '#3ba3dc', motif: snow(50, 84, 8, '#fff') }),
  princess({ label: 'ほしの プリンセス', color: '#b9c6ff', skin: '#c98f66', hair: '#2f2740', style: 'buns', dress: '#5b74dc', trim: '#ffe680', gem: '#ffc93c', motif: star(50, 84, 9, '#ffe680') }),
  princess({ label: 'すみれの プリンセス', color: '#d6c4fb', hair: '#6a4b8f', style: 'bob', dress: '#9b7be0', trim: '#eadffc', gem: '#d673c9', motif: flower(50, 84, 9, '#fff', '#ffc93c') }),
  princess({ label: 'ハートの プリンセス', color: '#f9bfe8', hair: '#f08cb0', style: 'twin', dress: '#e765b8', trim: '#ffd9f1', gem: '#f0506e', motif: heart(50, 84, 9, '#fff') }),
  princess({ label: 'にじの プリンセス', color: '#ffd0c4', hair: '#8a5230', style: 'buns', dress: '#ff7f6b', trim: '#ffe680', gem: '#5cbf7a', motif: `<g fill="none" stroke-width="2.600"><path d="M39,90a11,11 0 0 1 22,0" stroke="#fff"/><path d="M42,90a8,8 0 0 1 16,0" stroke="#ffe680"/><path d="M45,90a5,5 0 0 1 10,0" stroke="#8fd0f2"/></g>` }),
  princess({ label: 'りぼんの プリンセス', color: '#ffc0d8', skin: '#f3cfa8', hair: '#5a3a28', style: 'twin', dress: '#f267a0', trim: '#fff', gem: '#f0506e', motif: `<path d="M50,84l-13,-7v14zM50,84l13,-7v14z" fill="#fff"/><circle cx="50" cy="84" r="3.500" fill="#ffc93c"/><path d="M27,24l-9,-6v12zM27,24l9,-6v12zM73,24l-9,-6v12zM73,24l9,-6v12z" fill="#ff5f95"/>` }),
  princess({ label: 'ちょうちょの プリンセス', color: '#c9f0d0', hair: '#f0a04b', style: 'braid', dress: '#4fbf9a', trim: '#ffe680', gem: '#9b7be0', motif: `<g fill="#fff"><ellipse cx="44" cy="81" rx="6" ry="5"/><ellipse cx="56" cy="81" rx="6" ry="5"/><ellipse cx="45" cy="89" rx="4.500" ry="4"/><ellipse cx="55" cy="89" rx="4.500" ry="4"/></g><path d="M50,77v14" stroke="#9b7be0" stroke-width="2.600" stroke-linecap="round"/>` }),
  princess({ label: 'おかしの プリンセス', color: '#ffe0c0', hair: '#c97a4a', style: 'buns', dress: '#ffb0c8', trim: '#a8683c', gem: '#f0506e', motif: `<path d="M41,84h18l-3,9h-12z" fill="#a8683c"/><path d="M40,84q0,-7 6,-7q4,-5 8,0q6,0 6,7z" fill="#fff"/><circle cx="50" cy="75" r="3" fill="#f0506e"/>` }),
  princess({ label: 'つきよの プリンセス', color: '#b8b4f0', skin: '#a8714c', hair: '#241d38', style: 'long', dress: '#3f3f96', trim: '#c9c4ff', gem: '#ffd84d', motif: moon(50, 85, 8, '#ffe680') }),
  princess({ label: 'しんじゅの プリンセス', color: '#e8e4f8', hair: '#d9c8ee', style: 'wavy', dress: '#b9a8e8', trim: '#fff', gem: '#fff', motif: `<g fill="#fff" stroke="#d9c4e8" stroke-width="1.200"><circle cx="42" cy="82" r="4"/><circle cx="50" cy="86" r="5"/><circle cx="58" cy="82" r="4"/></g>` }),
];

const KATA: Treasure[] = [
  jewel('ルビー', '#ffb3c0', cut(ring(8, 38, 38, Math.PI / 8), '#f0405f', '#ff93a5', '#c41e3f')),
  jewel('トパーズ', '#ffd9a0', cut([[34, 12], [66, 12], [82, 28], [82, 76], [66, 92], [34, 92], [18, 76], [18, 28]], '#ffa020', '#ffd074', '#d97a00')),
  jewel('シトリン', '#fff0a0', cut(ring(6, 42, 40, 0), '#ffd21f', '#fff19a', '#dba400')),
  jewel('エメラルド', '#b4ecc0', cut([[30, 14], [70, 14], [86, 30], [86, 74], [70, 90], [30, 90], [14, 74], [14, 30]], '#2fb35f', '#8fe3a8', '#15803d')),
  jewel('アクアマリン', '#b3f0ec', cut([[50, 8], [66, 30], [79, 52], [80, 70], [68, 87], [50, 93], [32, 87], [20, 70], [21, 52], [34, 30]], '#35c6c0', '#a5f0ea', '#148f8c')),
  jewel('サファイア', '#b3d6fb', cut(ring(10, 42, 34, 0), '#2f7fe0', '#93c3fa', '#1a55ab')),
  jewel('ダイヤモンド', '#d5e4ff', `<path d="M24,20h52l18,24l-44,48l-44,-48z" fill="#bfe3fb" stroke="#7fb8e6" stroke-width="4" stroke-linejoin="round"/><path d="M24,20l-18,24h26z" fill="#e6f6ff"/><path d="M24,20h26l-18,24z" fill="#fff"/><path d="M50,20h26l-8,24h-36z" fill="#d5eefd"/><path d="M76,20l18,24h-26z" fill="#9fd0f5"/><path d="M6,44h26l18,48z" fill="#d5eefd"/><path d="M32,44h36l-18,48z" fill="#f3fbff"/><path d="M68,44h26l-44,48z" fill="#a9d7f7"/><path d="M6,44h88M32,44l18,48l18,-48l-18,-24z" fill="none" stroke="#fff" stroke-width="1.500"/>`),
  jewel('アメジスト', '#dccbfb', cut([[50, 8], [72, 24], [84, 50], [72, 78], [50, 94], [28, 78], [16, 50], [28, 24]], '#8f5fe0', '#cdb0fb', '#6636b0')),
  jewel('ピンクの ハート', '#fbc6ea', `<path d="M50,90C4,56 14,14 38,16q9,1 12,11q3,-10 12,-11C86,14 96,56 50,90z" fill="#f267b8" stroke="#c93a90" stroke-width="4" stroke-linejoin="round"/><path d="M50,74C24,54 28,30 39,31q8,1 11,12q3,-11 11,-12C72,30 76,54 50,74z" fill="#ffa9da"/><path d="M50,43v31M39,31l-8,-10M61,31l8,-10M29,48l-13,-2M71,48l13,-2M50,74v14" stroke="#fff" stroke-opacity=".6" stroke-width="1.600"/><path d="M27,40q1,-12 9,-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  jewel('しんじゅ', '#ffd9d0', `<path d="M6,60q0,-40 44,-42q44,2 44,42q-20,-8 -44,-8t-44,8z" fill="#ffb9a8"/><path d="M50,18v34M30,22l8,31M70,22l-8,31M15,36l12,20M85,36l-12,20" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/><circle cx="50" cy="60" r="19" fill="#fff" stroke="#ead6ea" stroke-width="3"/><path d="M38,58q2,-9 10,-10" stroke="#f7e4f7" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M6,62q20,30 44,30t44,-30q-12,18 -44,18t-44,-18z" fill="#ff9f8c"/>`),
  jewel('ガーネット', '#f2a8a8', cut(ring(12, 39, 39, 0), '#b3202c', '#f08a8a', '#7a0f1c')),
  jewel('ムーンストーン', '#d0dcf8', `<path d="M62,8a43,43 0 1 0 28,62a37,37 0 0 1 -28,-62z" fill="#c4d4fb" stroke="#8fa6e0" stroke-width="4" stroke-linejoin="round"/><path d="M52,20a32,32 0 0 0 -6,58" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>${star(78, 30, 11, '#ffe680')}`),
  jewel('スターサファイア', '#b3c4fb', `<circle cx="50" cy="52" r="39" fill="#2b4fc4" stroke="#17328a" stroke-width="4"/><circle cx="42" cy="42" r="26" fill="#5f86f0" opacity=".6"/><path d="M50,20Q52,50 82,52Q52,54 50,84Q48,54 18,52Q48,50 50,20zM28,30Q50,50 72,74Q48,54 28,30zM72,30Q52,54 28,74Q48,50 72,30z" fill="#fff"/>`),
  jewel('オパール', '#ffe0ee', `<ellipse cx="50" cy="52" rx="42" ry="33" fill="#ffe9f3" stroke="${GOLD}" stroke-width="5"/><path d="M14,46q18,-24 42,-22q-6,20 -40,30z" fill="#a8ecd8" opacity=".8"/><path d="M58,24q28,6 30,30q-24,2 -30,-30z" fill="#b9c6ff" opacity=".85"/><path d="M20,62q20,-10 34,20q-24,2 -34,-20z" fill="#ffc48a" opacity=".8"/><path d="M58,82q0,-22 28,-24q-4,20 -28,24z" fill="#ff9fc8" opacity=".85"/><path d="M26,42q6,-10 18,-12" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>`),
  jewel('にじいろ ジュエル', '#ffe8c0', `<path d="M26,14h48l20,28l-44,50l-44,-50z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M26,14l-20,28h22z" fill="#ff6f91"/><path d="M26,14h24l-22,28z" fill="#ff9a3c"/><path d="M50,14l-22,28h44z" fill="#ffe14d"/><path d="M50,14h24l-2,28z" fill="#7fd67a"/><path d="M74,14l20,28h-22z" fill="#4fb0e8"/><path d="M6,42h22l22,50z" fill="#f08cc8"/><path d="M28,42h44l-22,50z" fill="#fff3b8"/><path d="M72,42h22l-44,50z" fill="#9b7be0"/><path d="M6,42h88M28,42l22,50l22,-50" stroke="#fff" stroke-width="2" fill="none"/>`),
];

const UPPER: Treasure[] = [
  jewel('ティアラ', '#ffc4d8', `<path d="M12,78q-2,-30 -4,-44l20,18l22,-34l22,34l20,-18q-2,14 -4,44q-38,-12 -76,0z" fill="${GOLD}" stroke="#e09c14" stroke-width="3.500" stroke-linejoin="round"/><path d="M14,82q36,-12 72,0" fill="none" stroke="#fff3b8" stroke-width="5" stroke-linecap="round"/>${heart(50, 53, 12, '#f0506e')}<g fill="#fff" stroke="#e09c14" stroke-width="2"><circle cx="8" cy="33" r="5"/><circle cx="50" cy="16" r="6"/><circle cx="92" cy="33" r="5"/></g><circle cx="28" cy="63" r="5.500" fill="#3ba3dc"/><circle cx="72" cy="63" r="5.500" fill="#3ba3dc"/>`),
  jewel('ゆびわ', '#cfe6ff', `<circle cx="50" cy="64" r="26" fill="none" stroke="#e09c14" stroke-width="12"/><circle cx="50" cy="64" r="26" fill="none" stroke="${GOLD}" stroke-width="8"/><path d="M27,54q6,-14 16,-17" fill="none" stroke="#fff3b8" stroke-width="3" stroke-linecap="round"/><path d="M34,8h32l12,14l-28,26l-28,-26z" fill="#8fd4ff" stroke="#3b8fd0" stroke-width="3" stroke-linejoin="round"/><path d="M34,8l-12,14h20zM42,22l8,-14l8,14z" fill="#e9f8ff"/><path d="M42,22h16l-8,26z" fill="#c9ecff"/><path d="M22,22h56" stroke="#fff" stroke-width="1.600"/>`),
  jewel('ネックレス', '#e3d0fb', `<path d="M14,14q-6,48 36,54q42,-6 36,-54" fill="none" stroke="#d9b0e8" stroke-width="2.400"/><g fill="#fff" stroke="#d9b0e8" stroke-width="2">${[[13, 16], [13, 31], [18, 45], [27, 57], [39, 65], [61, 65], [73, 57], [82, 45], [87, 31], [87, 16]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.500"/>`).join('')}</g><path d="M50,58l14,14l-14,22l-14,-22z" fill="#9b5fe0" stroke="${GOLD}" stroke-width="4" stroke-linejoin="round"/><path d="M50,61l9,11h-18z" fill="#dcc4fb"/>`),
  jewel('ガラスの くつ', '#bff0f5', `<path d="M10,40q4,-20 16,-20q4,22 26,32q18,8 34,14q8,4 6,12h-44q-10,-4 -22,-22l-3,30h-8q0,-30 -5,-46z" fill="#a9e6f7" stroke="#4fb3d6" stroke-width="3.500" stroke-linejoin="round"/><path d="M26,24q4,20 24,30" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M62,64q14,4 22,8" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>${heart(54, 57, 9, '#ff8fb3')}`),
  jewel('まほうの ステッキ', '#fff0b0', `<path d="M42,56L18,92" stroke="#e765b8" stroke-width="8" stroke-linecap="round"/><path d="M38,62l-6,9M30,74l-6,9" stroke="#fff" stroke-width="2.600"/><path d="M44,54q-20,-2 -24,12q12,4 22,-6q4,14 16,14q2,-14 -10,-20z" fill="#ff9fd0"/>${star(60, 34, 30, GOLD)}${star(60, 35, 17, '#fff3b8')}<g fill="#ff8fb3"><circle cx="20" cy="22" r="4"/><circle cx="90" cy="70" r="4"/></g>`),
];

const LOWER: Treasure[] = [
  jewel('おしろ', '#ffc4d8', `<rect x="26" y="46" width="48" height="44" fill="#ffe3ee"/><rect x="10" y="38" width="20" height="52" fill="#ffd0e2"/><rect x="70" y="38" width="20" height="52" fill="#ffd0e2"/><rect x="39" y="28" width="22" height="30" fill="#ffe3ee"/><path d="M6,40l14,-24l14,24zM66,40l14,-24l14,24zM34,30l16,-26l16,26z" fill="#9b7be0" stroke="#9b7be0" stroke-width="2" stroke-linejoin="round"/><path d="M42,90v-15a8,8 0 0 1 16,0v15z" fill="#a8683c"/><g fill="#ffc93c"><rect x="16" y="50" width="8" height="12" rx="4"/><rect x="76" y="50" width="8" height="12" rx="4"/><rect x="46" y="36" width="8" height="12" rx="4"/></g><path d="M26,60h48" stroke="#ffb3cd" stroke-width="3" stroke-dasharray="6 4"/>${heart(50, 66, 5, '#f0506e')}`),
  jewel('ユニコーン', '#d9ccfb', `<path d="M56,26L66,2l4,26z" fill="${GOLD}" stroke="#eba91f" stroke-width="1.500" stroke-linejoin="round"/><path d="M34,24q-22,8 -22,38q0,18 10,28h28l4,-30z" fill="#ff9fd0"/><path d="M28,38q-10,18 -2,46" stroke="#b79bf0" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M42,20l2,-14l12,12c18,2 24,16 28,30q8,8 2,16q-10,8 -24,0q-2,12 0,26h-34q-4,-40 14,-70z" fill="#fff"/><path d="M50,20q-16,2 -18,18q12,2 20,-12z" fill="#8fd0f2"/><circle cx="62" cy="42" r="4" fill="${INK}"/><circle cx="63.400" cy="40.600" r="1.400" fill="#fff"/><circle cx="60" cy="54" r="5" fill="#ffb3cd"/><circle cx="82" cy="55" r="1.800" fill="${INK}"/><path d="M74,63q5,2 8,-1" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  jewel('カボチャの ばしゃ', '#ffe0b0', `<path d="M50,20c-30,-6 -44,12 -42,28c2,18 20,26 42,26s40,-8 42,-26c2,-16 -12,-34 -42,-28z" fill="#ff9a3c"/><path d="M50,20c-14,6 -18,40 0,54c18,-14 14,-48 0,-54zM28,20c-12,12 -12,40 2,50M72,20c12,12 12,40 -2,50" fill="none" stroke="#e8741a" stroke-width="3"/><path d="M38,38q12,-12 24,0v22h-24z" fill="#fff0b8" stroke="${GOLD}" stroke-width="3"/><path d="M50,20q-2,-10 8,-12" stroke="#5cbf7a" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="none" stroke="${GOLD}"><circle cx="26" cy="80" r="11" stroke-width="5"/><circle cx="74" cy="80" r="11" stroke-width="5"/><path d="M26,71v18M17,80h18M74,71v18M65,80h18" stroke-width="2.400"/></g>`),
  jewel('ドレス', '#ffd0ee', `<path d="M36,12l6,14h16l6,-14" fill="none" stroke="#f08cc8" stroke-width="5" stroke-linecap="round"/><path d="M36,24q14,8 28,0l-4,24h-20z" fill="#f267b8"/><path d="M40,48h20q8,26 30,38q-40,14 -80,0q22,-12 30,-38z" fill="#ff9fd6"/><path d="M40,48q-4,26 -14,40M50,48v43M60,48q4,26 14,40" stroke="#fff" stroke-width="2.600" fill="none" opacity=".8"/><path d="M12,86q38,13 76,0" stroke="#fff" stroke-width="5" stroke-dasharray="1 8" stroke-linecap="round" fill="none"/><path d="M50,47l-12,-6v13zM50,47l12,-6v13z" fill="${GOLD}"/><circle cx="50" cy="47.500" r="3.600" fill="#ffe680"/>`),
  jewel('まほうの かがみ', '#c9e8fb', `<path d="M46,70h8v22h-8z" fill="${GOLD}"/><path d="M36,93h28" stroke="${GOLD}" stroke-width="7" stroke-linecap="round"/><ellipse cx="50" cy="40" rx="31" ry="34" fill="${GOLD}"/><ellipse cx="50" cy="40" rx="24" ry="27" fill="#bfe9fb"/><path d="M36,46q2,-20 16,-26M44,54q2,-16 14,-24" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>${heart(50, 7, 8, '#f0506e')}<circle cx="20" cy="40" r="4" fill="#f267b8"/><circle cx="80" cy="40" r="4" fill="#f267b8"/><circle cx="50" cy="74" r="4" fill="#9b7be0"/>`),
];

const KANJI: Treasure[] = [
  kimono({ label: 'さくらひめ', color: '#ffc4d8', hair: '#33283f', dress: '#ff8fb3', trim: '#c93a6b', gem: '#ffe680', motif: flower(71, 26, 8, '#ffb3cd') + flower(24, 80, 4.5, '#fff') + flower(76, 80, 4.5, '#fff') }),
  kimono({ label: 'もみじひめ', color: '#ffd3a8', hair: '#33283f', dress: '#f0703c', trim: '#a83224', gem: '#ffd84d', motif: star(71, 26, 8, '#e23d3d') + star(24, 80, 4.5, '#ffd84d') + star(76, 80, 4.5, '#ffd84d') }),
  kimono({ label: 'つきひめ', color: '#fff0a8', hair: '#33283f', dress: '#4a5fb0', trim: '#2c3a7a', gem: '#ffd84d', motif: moon(72, 25, 9, '#ffd84d') + star(24, 80, 4, '#ffe680') + star(76, 80, 4, '#ffe680') }),
  kimono({ label: 'わかばひめ', color: '#c4ecc0', hair: '#4a342c', dress: '#5cbf7a', trim: '#2a7a44', gem: '#ffe680', motif: `<path d="M71,30q-10,-8 -4,-16q10,4 4,16zM71,30q10,-8 14,0q-8,8 -14,0z" fill="#8fdc7c"/>` + flower(24, 80, 4.5, '#fff') + flower(76, 80, 4.5, '#fff') }),
  kimono({ label: 'なみひめ', color: '#b8eeea', hair: '#33283f', dress: '#2fa8b8', trim: '#1a6f86', gem: '#fff', motif: `<circle cx="70" cy="25" r="6" fill="#fff" stroke="#9fe3dc" stroke-width="2"/><circle cx="78" cy="31" r="4" fill="#fff" stroke="#9fe3dc" stroke-width="2"/><path d="M18,82q4,-5 8,0M74,82q4,-5 8,0" stroke="#fff" stroke-width="2.600" fill="none" stroke-linecap="round"/>` }),
  kimono({ label: 'ゆきひめ', color: '#cfe8fb', hair: '#5a6a8f', dress: '#a8d8f7', trim: '#4f8fd0', gem: '#fff', motif: snow(72, 26, 8, '#6cbcf0') + snow(24, 80, 4.5, '#fff') + snow(76, 80, 4.5, '#fff') }),
  kimono({ label: 'ふじひめ', color: '#dccbfb', hair: '#33283f', dress: '#a17be0', trim: '#5f3fa8', gem: '#ffd3f0', motif: `<g fill="#cdb0fb"><circle cx="69" cy="22" r="5"/><circle cx="77" cy="26" r="5"/><circle cx="72" cy="31" r="4.500"/><circle cx="79" cy="35" r="3.500"/></g>` + flower(24, 80, 4.5, '#fff') + flower(76, 80, 4.5, '#fff') }),
  kimono({ label: 'きらきらひめ', color: '#ffe0f4', hair: '#33283f', dress: '#f267b8', trim: '#ffc93c', gem: '#9b3fc0', motif: `<path d="M64,20h14l5,7l-12,12l-12,-12z" fill="#8fd4ff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>` + star(24, 80, 4.5, '#ffe680') + star(76, 80, 4.5, '#ffe680') }),
];

export const TREASURES: Record<Script, Treasure[]> = { hira: HIRA, kata: KATA, upper: UPPER, lower: LOWER, kanji: KANJI };

/** 宝石のしるし(「じぶんで」で書けた文字につける) */
export const GEM = `<path d="M24,20h52l18,24l-44,48l-44,-48z" fill="#ff8fc7" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="M24,20l-18,24h26z" fill="#ffc4e2"/><path d="M24,20h26l-18,24z" fill="#ffe3f2"/><path d="M50,20h26l-8,24h-36z" fill="#ffb0d8"/><path d="M76,20l18,24h-26z" fill="#e765b8"/><path d="M6,44h26l18,48z" fill="#ff9fd0"/><path d="M32,44h36l-18,48z" fill="#ffd0e9"/><path d="M68,44h26l-44,48z" fill="#d94fa6"/>`;
