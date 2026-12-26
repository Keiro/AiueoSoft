import { art } from './dom.ts';

/** 案内役のひよこ */
export const chick = (cls = '') =>
  art(
    '-104 -96 208 184',
    `<g class="chick-body">
      <path d="M-10,-58q-6,-16 4,-24q2,10 6,14q4,-12 14,-12q-2,12 -10,22z" fill="#ffb52e"/>
      <path d="M-20,58v14m-9,2h18M20,58v14m-9,2h18" stroke="#ff8a3c" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path class="wing-l" d="M-60,-4q-28,14 -16,36q18,2 28,-14z" fill="#ffc93c"/>
      <path class="wing-r" d="M60,-4q30,-16 36,-36q-26,-6 -44,14z" fill="#ffc93c"/>
      <ellipse rx="66" ry="62" fill="#ffdd55"/>
      <ellipse cy="22" rx="42" ry="34" fill="#fff0ae"/>
      <g class="eyes" fill="#4b3b5a"><circle cx="-22" cy="-14" r="7"/><circle cx="22" cy="-14" r="7"/></g>
      <circle cx="-20" cy="-17" r="2.4" fill="#fff"/><circle cx="24" cy="-17" r="2.4" fill="#fff"/>
      <path d="M-10,-4h20l-10,12z" fill="#ff8a3c" stroke="#ff8a3c" stroke-width="4" stroke-linejoin="round"/>
      <g class="pompom" fill="#ff7fa8"><circle cx="-84" cy="-14" r="17"/><circle cx="-70" cy="-24" r="11" fill="#ffb3cd"/><circle cx="94" cy="-44" r="17"/><circle cx="82" cy="-56" r="11" fill="#ffb3cd"/></g>
      <path class="crown" d="M-30,-52l-7,-34l20,14l17,-22l17,22l20,-14l-7,34q-30,-10 -60,0z" fill="#ffc93c" stroke="#eba91f" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="-40" cy="2" r="9" fill="#ffa7a0"/><circle cx="40" cy="2" r="9" fill="#ffa7a0"/>
    </g>`,
    `chick ${cls}`,
  );
