// 강아지 연기 장면용 자세 만들기(마스코트 dog.svg와 같은 모양·색).
// 좌표는 dog.svg(240×260) 기준이고, 낱말 그림(240×240)에 맞게 줄여 넣는다.
import { E, C, P, R, rot, sw, NS, K } from './lib.mjs';

const FUR = '#F4BE84', EAR = '#C67F4A', CREAM = '#FFF3E0', SCARF = '#4FD1AE';
let uid = 0;

/** 팔 끝(손) 위치: 어깨 기준 각도 a(시계 방향 +) */
export const hand = (side, a) => {
  const sx = side === 'L' ? 77 : 163, r = (a * Math.PI) / 180;
  return [sx - 36 * Math.sin(r), 176 + 36 * Math.cos(r)];
};

/**
 * o: { eyes: open|happy|closed|wide|squeeze|tiny, brows: none|sad|angry, mouth: closed|open|o|frown|wavy|tongue|grit,
 *      armL, armR(도), headTilt, tilt(몸 전체), footL:[dx,dy], footR, blush(진한 볼), behind(뒤 소품, 강아지 좌표), hold(앞 소품, 강아지 좌표),
 *      faceExtra(얼굴 위 소품, 강아지 좌표), s(크기), tx, ty }
 */
export function dog(o = {}) {
  const id = ++uid;
  const s = o.s ?? 0.84, tx = o.tx ?? 120 - 120 * s, ty = o.ty ?? 8;
  const T = `translate(${tx} ${ty}) scale(${s})${o.tilt ? ` rotate(${o.tilt} 120 200)` : ''}`;
  const [flx, fly] = o.footL ?? [0, 0], [frx, fry] = o.footR ?? [0, 0];
  const arm = (side, a) => {
    const x = side === 'L' ? 64 : 150, px = side === 'L' ? 77 : 163;
    return `<g ${rot(a, px, 176)}>${R(x, 170, 26, 50, 13, FUR, sw(6))}${E(px, 212, 6, 4.5, '#FFB0A8', NS)}</g>`;
  };
  const eyes = {
    open: E(94, 100, 11, 14, K, NS) + E(146, 100, 11, 14, K, NS) + C(98, 94, 4.5, '#fff', NS) + C(150, 94, 4.5, '#fff', NS) + C(91, 106, 2, '#fff', NS) + C(143, 106, 2, '#fff', NS),
    happy: P('M82 104 Q 94 88 106 104 M134 104 Q 146 88 158 104', 'none', sw(6)),
    closed: P('M82 100 Q 94 110 106 100 M134 100 Q 146 110 158 100', 'none', sw(6)),
    wide: E(94, 98, 13, 17, K, NS) + E(146, 98, 13, 17, K, NS) + C(98, 92, 5.5, '#fff', NS) + C(150, 92, 5.5, '#fff', NS),
    squeeze: P('M84 90 L 104 100 L 84 110 M156 90 L 136 100 L 156 110', 'none', sw(6)),
    tiny: E(94, 100, 13, 16, '#fff', sw(4)) + E(146, 100, 13, 16, '#fff', sw(4)) + C(94, 102, 5, K, NS) + C(146, 102, 5, K, NS),
    teary: E(94, 100, 11, 14, K, NS) + E(146, 100, 11, 14, K, NS) + C(98, 94, 5, '#fff', NS) + C(150, 94, 5, '#fff', NS) + C(90, 104, 3, '#fff', NS) + C(142, 104, 3, '#fff', NS) +
      P('M84 112 Q 94 118 104 112 M136 112 Q 146 118 156 112', 'none', `stroke="#74C0FC" ${sw(4)}`),
  }[o.eyes ?? 'open'];
  const brows = { none: '', sad: P('M80 80 L 104 70 M136 70 L 160 80', 'none', sw(5)), angry: P('M80 70 L 106 82 M134 82 L 160 70', 'none', sw(6)) }[o.brows ?? 'none'];
  const mouth = {
    closed: P('M120 128 V 134 M120 134 Q 110 144 100 136 M120 134 Q 130 144 140 136', 'none', sw(4.5)),
    open: P('M120 128 V 133', 'none', sw(4.5)) + P('M100 135 Q 120 166 140 135 Q 120 141 100 135 Z', '#8C3A4E', sw(4.5)) + P('M110 148 Q 120 160 130 148 Q 120 143 110 148 Z', '#FF8FA3', NS),
    o: P('M120 128 V 132', 'none', sw(4.5)) + E(120, 143, 8, 10, '#8C3A4E', sw(4.5)),
    frown: P('M120 128 V 134 M104 146 Q 120 132 136 146', 'none', sw(4.5)),
    wavy: P('M120 128 V 134 M100 142 q 5 -6 10 0 q 5 6 10 0 q 5 -6 10 0 q 5 6 10 0', 'none', sw(4)),
    tongue: P('M120 128 V 134 M120 134 Q 110 144 100 136 M120 134 Q 130 144 140 136', 'none', sw(4.5)) + P('M112 140 Q 112 158 120 158 Q 128 158 128 140 Z', '#FF8FA3', sw(4)),
    grit: R(100, 134, 40, 16, 6, '#fff', sw(4)) + P('M110 134 V 150 M120 134 V 150 M130 134 V 150', 'none', sw(3)),
  }[o.mouth ?? 'closed'];
  const blushCol = o.blush ?? '#FF8FA3', blushOp = o.blush ? '.8' : '.55';
  const head = `<g class="head" ${o.headTilt ? rot(o.headTilt, 120, 130) : ''}>` +
    P('M110 40 Q 114 22 124 32 Q 132 20 136 38 Z', FUR, sw(6)) + E(120, 100, 76, 66, FUR, sw(6)) + E(120, 126, 42, 30, CREAM, NS) +
    `<g clip-path="url(#hc${id})">${C(196, 150, 70, K, 'opacity=".09"')}</g>` + E(96, 58, 16, 9, '#fff', `${rot(-20, 96, 58)} opacity=".5"`) +
    P('M64 56 C 34 60 20 108 32 140 C 40 160 62 158 70 140 C 80 116 84 78 64 56 Z', EAR, sw(6)) +
    P('M176 56 C 206 60 220 108 208 140 C 200 160 178 158 170 140 C 160 116 156 78 176 56 Z', EAR, sw(6)) +
    E(74, 126, 12, 7, blushCol, `${NS} opacity="${blushOp}"`) + E(166, 126, 12, 7, blushCol, `${NS} opacity="${blushOp}"`) +
    `<g stroke="${K}" stroke-linecap="round" fill="none">${eyes}${brows}` +
    P('M107 114 Q 120 107 133 114 Q 133 124 120 128 Q 107 124 107 114 Z', K, sw(3)) + E(115, 114, 4, 2.4, '#fff', `${NS} opacity=".7"`) + mouth + '</g>' +
    (o.faceExtra ?? '') + '</g>';
  const body =
    (o.behind ?? '') +
    `<g class="tube"><path d="M158 206 C 182 204 194 184 190 162" fill="none" stroke="${K}" stroke-width="24"/><path d="M158 206 C 182 204 194 184 190 162" fill="none" stroke="${FUR}" stroke-width="11"/></g>` +
    E(120, 196, 50, 46, FUR, sw(6)) + E(120, 206, 30, 30, CREAM, NS) + `<g clip-path="url(#bc${id})">${C(176, 226, 54, K, 'opacity=".1"')}</g>` +
    E(94 + flx, 238 + fly, 21, 12, FUR, sw(6)) + E(146 + frx, 238 + fry, 21, 12, FUR, sw(6)) +
    P('M74 156 Q 120 178 166 156 Q 164 168 152 172 L 120 202 L 88 172 Q 76 168 74 156 Z', SCARF, sw(6)) +
    C(108, 176, 3.6, '#fff', NS) + C(132, 176, 3.6, '#fff', NS) + C(120, 190, 3.6, '#fff', NS) +
    (o.armsFront ? head + arm('L', o.armL ?? 0) + arm('R', o.armR ?? 0) : arm('L', o.armL ?? 0) + arm('R', o.armR ?? 0) + head) + (o.hold ?? '');
  const defs = `<clipPath id="hc${id}"><ellipse cx="120" cy="100" rx="76" ry="66"/></clipPath><clipPath id="bc${id}"><ellipse cx="120" cy="196" rx="50" ry="46"/></clipPath>`;
  return { defs, body: `<g transform="${T}">${body}</g>` };
}
