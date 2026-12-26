import { art, h } from './dom.ts';

const apple = (x: number, y: number, r: number) =>
  `<g transform="translate(${x},${y}) scale(${r / 10})"><path d="M0,-6c-4,-4 -11,-2 -11,5c0,7 6,11 11,9c5,2 11,-2 11,-9c0,-7 -7,-9 -11,-5z" fill="#f0506e"/><path d="M0,-6q0,-4 2,-6" stroke="#a8683c" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M2,-9q5,-5 8,-1q-4,4 -8,1z" fill="#6cc36c"/><path d="M-7,-2q1,-3 3,-3" stroke="#fff" stroke-width="1.800" stroke-linecap="round" fill="none"/></g>`;

const SPOTS: Record<number, [number, number][]> = {
  1: [[50, 52]],
  2: [[28, 52], [72, 52]],
  3: [[50, 28], [26, 72], [74, 72]],
  4: [[28, 28], [72, 28], [28, 74], [72, 74]],
  5: [[24, 26], [76, 26], [50, 52], [24, 78], [76, 78]],
};
/** りんごの数で、かずを見せる。6より多いときは、5こ と あといくつ に分ける */
function apples(n: number): string {
  if (n <= 5) return SPOTS[n]!.map(([x, y]) => apple(x, y, n === 1 ? 30 : n === 2 ? 19 : 17)).join('');
  return (
    `<path d="M3,50h94" stroke="#dccf9f" stroke-width="2" stroke-dasharray="4 4"/>` +
    Array.from({ length: n }, (_, i) => apple(12 + (i % 5) * 19, i < 5 ? 30 : 74, 8.2)).join('')
  );
}

const TABLE = `<path d="M10,54h80" stroke="#c98a4b" stroke-width="10" stroke-linecap="round"/><path d="M22,58v32M78,58v32" stroke="#a8683c" stroke-width="7" stroke-linecap="round"/>`;
const BALL = (y: number) =>
  `<circle cx="50" cy="${y}" r="15" fill="#f0506e"/><path d="M36,${y - 5}q14,8 28,0M36,${y + 6}q14,-8 28,0" stroke="#fff" stroke-width="3" fill="none"/>`;

/** 絵文字では伝わりにくいものだけ、絵を描く */
const DRAWN: Record<string, string> = {
  ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`n${i + 1}`, apples(i + 1)])),
  soil: `<path d="M6,84q12,-40 44,-40t44,40q-44,12 -88,0z" fill="#a8683c"/><g fill="#7f4a26"><circle cx="32" cy="70" r="4"/><circle cx="52" cy="62" r="3"/><circle cx="68" cy="74" r="4"/><circle cx="46" cy="80" r="3"/></g><path d="M50,46v-18" stroke="#5cbf7a" stroke-width="5" stroke-linecap="round"/><path d="M50,30q-18,2 -20,-14q18,-2 20,14zM50,28q16,0 18,-16q-17,0 -18,16z" fill="#6cc36c"/>`,
  stone: `<path d="M14,72q-6,-24 14,-36q22,-16 42,0q22,12 16,36q-2,12 -36,12t-36,-12z" fill="#a9b0bd"/><path d="M28,42q18,-14 34,-4" stroke="#dfe3ec" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M62,62l10,6M34,68l8,-4" stroke="#7f8796" stroke-width="4" stroke-linecap="round"/>`,
  river: `<rect x="4" y="14" width="92" height="76" rx="14" fill="#a5dda0"/><path d="M40,14h22c-14,18 22,24 14,44c-4,12 -6,20 6,32h-58c-8,-14 2,-22 8,-32c8,-14 -10,-22 8,-44z" fill="#4fb0e8"/><path d="M48,24q-4,8 2,14M54,48q6,8 0,16M40,68q-6,8 -2,14M60,72q-2,6 4,10" stroke="#fff" stroke-width="3.500" stroke-linecap="round" fill="none"/><path d="M20,44v10M84,30v10" stroke="#a8683c" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="36" r="10" fill="#3c9f5c"/><circle cx="84" cy="24" r="9" fill="#3c9f5c"/>`,
  inside: `<path d="M12,42h76v44q0,6 -6,6h-64q-6,0 -6,-6z" fill="#f0c48a"/><path d="M12,42l-8,-14M88,42l8,-14" stroke="#c98a4b" stroke-width="7" stroke-linecap="round"/><path d="M22,48h56v36h-56z" fill="#a8683c"/>${BALL(67)}`,
  above: `${TABLE}${BALL(33)}<path d="M84,40v-24m-8,8l8,-9l8,9" stroke="#3ba3dc" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  below: `${TABLE.replaceAll('54', '26').replaceAll('58v32', '30v60')}${BALL(74)}<path d="M50,36v15m-7,-6l7,7l7,-7" stroke="#3ba3dc" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
};

export const isDrawn = (pic: string) => Object.hasOwn(DRAWN, pic);

export const picture = (pic: string): Element =>
  isDrawn(pic) ? art('0 0 100 100', DRAWN[pic]!, 'pic') : h('span', { class: 'pic emoji', 'aria-hidden': 'true' }, pic);
