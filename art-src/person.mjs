// 사람 기본형(머리 큰 2등신, 실제 인물 닮지 않게 단순화). 4.5차 사람·가족·직업 그림에 쓴다.
import { svg, E, C, P, R, tube, sw, NS, K, ground, shadow, hl, eyes, cheeks, smile, sil } from './lib.mjs';

export const SKIN = '#FFE0C7';
/**
 * o: { hair, hairBack(뒷머리 경로), hairFront(앞머리 경로), outfit, outfit2(아래옷), shoes,
 *      back(몸 뒤 소품), over(몸 위 소품: 앞치마·청진기), headTop(모자 등), face(얼굴 위 소품: 안경·수염), hold(손 소품),
 *      armL/armR(경로, 기본은 아래로), mouth: smile|open, eyeS, baby }
 */
export function person(o = {}) {
  const skin = o.skin ?? SKIN;
  const headS = C(120, 88, 48, skin), bodyS = o.body ?? P('M84 138 C 78 168 76 194 78 206 L 162 206 C 164 194 162 168 156 138 C 146 132 94 132 84 138 Z', o.outfit ?? '#74C0FC');
  const armL = o.armL ?? 'M88 148 C 76 162 72 178 74 190', armR = o.armR ?? 'M152 148 C 164 162 168 178 166 190';
  const end = d => d.trim().split(/\s+/).slice(-2).map(Number);
  const [lx, ly] = end(armL), [rx, ry] = end(armR);
  const legs = o.legs ?? (tube('M104 204 V 216 M136 204 V 216', 12, o.outfit2 ?? '#5C7CFA') + E(100, 220, 14, 7, o.shoes ?? '#4A3E5C', sw(5)) + E(140, 220, 14, 7, o.shoes ?? '#4A3E5C', sw(5)));
  const mouth = o.mouth === 'open'
    ? P('M110 112 Q 120 126 130 112 Z', '#8C3A4E', sw(4))
    : smile(120, 110, 8, 4);
  return svg({
    ground: ground(56, 226),
    body: (o.back ?? '') + (o.hairBack ?? '') + legs + tube(armL, 11, o.sleeve ?? o.outfit ?? '#74C0FC') + tube(armR, 11, o.sleeve ?? o.outfit ?? '#74C0FC') +
      bodyS + (o.over ?? '') + C(lx, ly, 9, skin, sw(5)) + C(rx, ry, 9, skin, sw(5)) +
      C(73, 92, 9, skin, sw(5)) + C(167, 92, 9, skin, sw(5)) + headS + (o.hairFront ?? '') + (o.headTop ?? '') + (o.hold ?? ''),
    clip: sil(bodyS),
    shade: shadow(180, 200, 60, 0.1),
    hi: '',
    detail: eyes(102, 138, 92, o.eyeS ?? 0.75) + cheeks(92, 148, 104, 0.75) + mouth + (o.face ?? ''),
  });
}

/* 자주 쓰는 머리 모양 */
export const HAIR = {
  short: c => P('M72 88 C 68 48 100 34 122 36 C 150 36 174 54 168 90 C 162 70 146 60 126 62 C 112 70 92 66 80 74 C 76 78 74 82 72 88 Z', c),
  fringe: c => P('M72 90 C 66 46 100 32 120 34 C 140 32 174 46 168 90 C 160 74 150 64 134 62 L 128 72 L 120 62 L 110 72 L 104 62 C 90 64 78 74 72 90 Z', c),
  longBack: c => P('M70 80 C 60 120 58 160 70 176 L 170 176 C 182 160 180 120 170 80 Z', c),
  bun: c => C(120, 34, 18, c) + P('M72 88 C 68 52 96 40 120 40 C 144 40 172 52 168 88 C 160 70 142 62 120 62 C 98 62 80 70 72 88 Z', c),
  side: c => P('M72 92 C 66 70 70 62 76 58 L 82 80 Z M168 92 C 174 70 170 62 164 58 L 158 80 Z', c),
  curl: c => P('M118 42 C 110 28 126 20 132 30 C 136 38 126 42 122 36', 'none', `stroke="${c}" ${sw(7)}`),
  pigtails: c => C(66, 60, 18, c) + C(174, 60, 18, c),
};
export const glasses = (y = 92) => C(102, y, 13, 'none', sw(4)) + C(138, y, 13, 'none', sw(4)) + P(`M115 ${y} H 125`, 'none', sw(4));
