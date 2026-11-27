// 낱말 그림 제작 도우미(4차). 스타일 가이드 v0를 코드로 지킨다.
// 결과 SVG(src/assets/art/words/*.svg)가 단일 원본이고, 이 파일은 그 SVG를 일관되게 그리기 위한 저작 도구다.
// 그룹 규칙: #ground(바닥 그림자) #body(외곽선+채움, 선화에서 흰색) #shade(명암) #detail(눈·무늬) .tube(두 겹 선)
import { writeFileSync, mkdirSync } from 'node:fs';

export const K = '#3B2A4F';
export const OUT = process.env.ART_OUT ?? 'src/assets/art/words';
export const PAL = {
  red: '#FF6B6B', red2: '#E8505B', orange: '#FFA94D', yellow: '#FFD43B', yellow2: '#FFE066', green: '#69DB7C', green2: '#40C057',
  sky: '#74C0FC', blue: '#5C9BF5', pink: '#FF9FCB', pink2: '#F9A8D4', purple: '#B197FC', brown: '#A86B43', brown2: '#B9773F',
  cream: '#FFF6EC', white: '#FFFFFF', gray: '#ADB5BD', gray2: '#CED4DA', tan: '#E9B97A', peach: '#FFC9A8', black: '#4A3E5C',
};

/* 기본 도형: 채움(f)과 추가 속성(x) */
export const E = (cx, cy, rx, ry, f, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${x}/>`;
export const C = (cx, cy, r, f, x = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${x}/>`;
export const P = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
export const R = (x0, y0, w, h, rx, f, x = '') => `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${x}/>`;
export const rot = (a, cx, cy) => `transform="rotate(${a} ${cx} ${cy})"`;
export const sw = n => `stroke-width="${n}"`;
export const NS = 'stroke="none"';

/** 두 겹 선(다리·줄기·끈): 바깥 잉크 + 안쪽 색. 선화에서는 안쪽이 흰색이 된다. */
export const tube = (d, w, col) =>
  `<g class="tube"><path d="${d}" fill="none" stroke="${K}" stroke-width="${w + 12}"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/></g>`;

/* 명암 */
export const ground = (rx = 60, cy = 222, col = K, o = 0.12) => E(120, cy, rx, 7, col, `opacity="${o}"`);
export const shadow = (cx = 184, cy = 168, r = 80, o = 0.12) => C(cx, cy, r, K, `opacity="${o}"`);
export const hl = (cx, cy, rx, ry, a = -35, o = 0.7) => E(cx, cy, rx, ry, '#fff', `${rot(a, cx, cy)} opacity="${o}"`);

/* 얼굴 */
export const eyes = (x1, x2, y, s = 1) =>
  E(x1, y, 7.5 * s, 9.5 * s, K, NS) + E(x2, y, 7.5 * s, 9.5 * s, K, NS) +
  C(x1 + 2.5 * s, y - 4 * s, 3 * s, '#fff', NS) + C(x2 + 2.5 * s, y - 4 * s, 3 * s, '#fff', NS);
export const happyEyes = (x1, x2, y, s = 1) =>
  P(`M${x1 - 8 * s} ${y + 3 * s} Q ${x1} ${y - 8 * s} ${x1 + 8 * s} ${y + 3 * s}`, 'none', sw(5 * s)) +
  P(`M${x2 - 8 * s} ${y + 3 * s} Q ${x2} ${y - 8 * s} ${x2 + 8 * s} ${y + 3 * s}`, 'none', sw(5 * s));
export const cheeks = (x1, x2, y, s = 1, col = '#FF9FB8') =>
  E(x1, y, 10 * s, 6 * s, col, `${NS} opacity=".55"`) + E(x2, y, 10 * s, 6 * s, col, `${NS} opacity=".55"`);
export const smile = (cx, y, w = 10, s = 4.5) => P(`M${cx - w} ${y} Q ${cx} ${y + w * 0.8} ${cx + w} ${y}`, 'none', sw(s));
export const omouth = (cx, y, r = 6) => E(cx, y, r * 0.8, r, '#8C3A4E', `${sw(3.5)}`);
/** 기본 얼굴: 눈·볼·입 (cx = 얼굴 가운데, y = 눈 높이, gap = 눈 사이 절반) */
export const face = (cx, y, { gap = 20, s = 1, mouth = 'smile', mouthY = 18, cheek = true, cheekCol } = {}) =>
  eyes(cx - gap, cx + gap, y, s) + (cheek ? cheeks(cx - gap - 14 * s, cx + gap + 14 * s, y + 16 * s, s, cheekCol) : '') +
  (mouth === 'smile' ? smile(cx, y + mouthY * s, 8 * s) : mouth === 'o' ? omouth(cx, y + (mouthY + 4) * s, 5 * s) : '');

/** SVG 조립. clip: 명암을 자를 실루엣, shade: 잘린 명암, hi: 자르지 않는 하이라이트 */
export function svg({ ground: g = ground(), body = '', clip = '', shade = '', hi = '', detail = '', defs = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs>${clip ? `<clipPath id="clip">${clip}</clipPath>` : ''}${defs}</defs>
  <g id="ground">${g}</g>
  <g id="body" stroke="${K}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">${body}</g>
  <g id="shade">${clip && shade ? `<g clip-path="url(#clip)">${shade}</g>` : shade}${hi}</g>
  <g id="detail" stroke="${K}" stroke-linecap="round" stroke-linejoin="round" fill="none">${detail}</g>
</svg>
`;
}

/** 실루엣 문자열에서 채움·속성을 뺀 clip 모양 */
export const sil = s => s.replace(/fill="[^"]*"/g, '').replace(/stroke-width="[^"]*"/g, '');

const done = [];
export function save(id, content) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/${id}.svg`, content);
  done.push(id);
}
export const report = () => console.log(`${done.length}장: ${done.join(' ')}`);

/* ---------- 네발 동물 기본형(앉은 정면, 머리 큼) ----------
   col 몸색, belly 배·주둥이색. back: 몸 뒤(꼬리·갈기·뒤쪽 귀), front: 머리 위에(귀·주둥이·뿔), det: 추가 무늬 */
export function critter({ col, belly = PAL.cream, back = '', front = '', det = '', eyeY = 108, gap = 21, muzzle = true,
  muzzleCol, nose = K, mouth = 'smile', cheek = true, head = [120, 108, 58, 50], bodyE = [120, 178, 48, 40], feet = true, feetCol, ground: g }) {
  const [hx, hy, hrx, hry] = head, [bx, by, brx, bry] = bodyE;
  const headS = E(hx, hy, hrx, hry, col), bodyS = E(bx, by, brx, bry, col);
  const mz = muzzle ? E(hx, eyeY + 22, 24, 17, muzzleCol ?? belly, sw(5)) : '';
  const body = back + bodyS + E(bx, by + 8, brx * 0.55, bry * 0.62, belly, NS) +
    (feet ? E(bx - 26, by + 36, 20, 11, feetCol ?? col) + E(bx + 26, by + 36, 20, 11, feetCol ?? col) : '') +
    headS + front + mz;
  const noseS = muzzle ? P(`M${hx - 7} ${eyeY + 16} Q ${hx} ${eyeY + 12} ${hx + 7} ${eyeY + 16} Q ${hx} ${eyeY + 24} ${hx - 7} ${eyeY + 16} Z`, nose, sw(3)) +
    (mouth === 'smile' ? P(`M${hx} ${eyeY + 22} V ${eyeY + 26} M${hx} ${eyeY + 26} Q ${hx - 7} ${eyeY + 33} ${hx - 13} ${eyeY + 28} M${hx} ${eyeY + 26} Q ${hx + 7} ${eyeY + 33} ${hx + 13} ${eyeY + 28}`, 'none', sw(3.5)) : '') : '';
  return svg({
    ground: g ?? ground(64),
    body,
    clip: sil(headS + bodyS),
    shade: shadow(184, 168, 80, 0.11),
    hi: hl(hx - hrx * 0.55, hy - hry * 0.45, 8, 14, 35, 0.6),
    detail: eyes(hx - gap, hx + gap, eyeY, 1) + (cheek ? cheeks(hx - gap - 15, hx + gap + 15, eyeY + 18) : '') + noseS + det,
  });
}

/* ---------- 새 기본형(통통한 몸, 날개, 부리) ---------- */
export function bird({ col, belly = PAL.cream, beakCol = PAL.orange, back = '', front = '', det = '', wing, feetCol = PAL.orange,
  bodyE = [120, 140, 66, 72], eyeY = 106, gap = 22, beak = 'small' }) {
  const [bx, by, brx, bry] = bodyE;
  const bodyS = E(bx, by, brx, bry, col);
  const w = wing ?? col;
  const wings = P(`M${bx - brx + 6} ${by - 6} C ${bx - brx - 22} ${by + 18} ${bx - brx - 6} ${by + 48} ${bx - brx + 22} ${by + 40} Z`, w, sw(6)) +
    P(`M${bx + brx - 6} ${by - 6} C ${bx + brx + 22} ${by + 18} ${bx + brx + 6} ${by + 48} ${bx + brx - 22} ${by + 40} Z`, w, sw(6));
  const feetS = tube(`M${bx - 18} ${by + bry - 6} V ${by + bry + 8} M${bx + 18} ${by + bry - 6} V ${by + bry + 8}`, 5, feetCol) +
    P(`M${bx - 30} ${by + bry + 10} Q ${bx - 18} ${by + bry + 2} ${bx - 6} ${by + bry + 10} Z M${bx + 6} ${by + bry + 10} Q ${bx + 18} ${by + bry + 2} ${bx + 30} ${by + bry + 10} Z`, feetCol, sw(5));
  const beakS = beak === 'small'
    ? P(`M${bx - 12} ${eyeY + 16} Q ${bx} ${eyeY + 10} ${bx + 12} ${eyeY + 16} L ${bx} ${eyeY + 32} Z`, beakCol, sw(5))
    : beak;
  return svg({
    ground: ground(56, 224),
    body: back + feetS + bodyS + E(bx, by + 22, brx * 0.62, bry * 0.6, belly, NS) + wings + front + beakS,
    clip: sil(bodyS),
    shade: shadow(bx + 66, by + 40, 76, 0.11),
    hi: hl(bx - brx * 0.5, by - bry * 0.55, 8, 15, 35, 0.6),
    detail: eyes(bx - gap, bx + gap, eyeY, 1) + cheeks(bx - gap - 14, bx + gap + 14, eyeY + 18) + det,
  });
}

/** 둥근 사물 기본형: 모양(shape)과 무늬(det). 명암은 모양으로 자른다. */
export function thing({ shape, extraBack = '', extraFront = '', det = '', shadeC = [190, 170, 86], hiP, g = ground(60), faceAt, faceOpt }) {
  return svg({
    ground: g,
    body: extraBack + shape + extraFront,
    clip: sil(shape),
    shade: shadow(shadeC[0], shadeC[1], shadeC[2], 0.12),
    hi: hiP ? hl(...hiP) : '',
    detail: det + (faceAt ? face(faceAt[0], faceAt[1], faceOpt) : ''),
  });
}

/** 좌우 대칭 경로: 절대 좌표 명령(M L C Q S T H V Z)만 지원. x → 240 - x */
export function mirror(d, axis = 120) {
  const toks = d.match(/[A-Za-z]|-?[\d.]+/g);
  let cmd = '', out = [];
  const pairCmds = 'MLCQST';
  let idx = 0;
  for (const t of toks) {
    if (/[A-Za-z]/.test(t)) { cmd = t; idx = 0; out.push(t); continue; }
    let v = parseFloat(t);
    if (cmd === 'H' || (pairCmds.includes(cmd) && idx % 2 === 0)) v = 2 * axis - v;
    idx++; out.push(+v.toFixed(2));
  }
  return out.join(' ');
}
/** 좌우 한 쌍(왼쪽 경로 + 거울) */
export const pair = (d, f, x = '') => P(d, f, x) + P(mirror(d), f, x);

/** 가장자리가 둥글게 물결치는 원(갈기·양털·구름) */
export function scallop(cx, cy, r, n, amp, f, x = '', ry = r) {
  let d = '';
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * Math.PI * 2 - Math.PI / 2;
    const px = cx + r * Math.cos(a), py = cy + ry * Math.sin(a);
    if (k === 0) { d += `M${px.toFixed(1)} ${py.toFixed(1)}`; continue; }
    const am = a - Math.PI / n;
    const qx = cx + (r + amp) * Math.cos(am), qy = cy + (ry + amp) * Math.sin(am);
    d += ` Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)}`;
  }
  return P(d + ' Z', f, x);
}
