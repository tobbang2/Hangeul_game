// 5.1차 끝말잇기 낱말 2: 자연·날씨·바다·탈것
import { svg, save, report, E, C, P, R, tube, pair, scallop, rot, sw, NS, K, ground, shadow, hl, sil } from './lib.mjs';

const leaf = (x, y, a, len = 40, col = '#69DB7C') =>
  P(`M${x} ${y} C ${x + len * 0.3} ${y - len * 0.45} ${x + len * 0.8} ${y - len * 0.45} ${x + len} ${y} C ${x + len * 0.8} ${y + len * 0.4} ${x + len * 0.3} ${y + len * 0.4} ${x} ${y} Z`, col, `${sw(5)} ${rot(a, x, y)}`);
const cloudP = (cx, cy, s = 1) =>
  `M${cx - 70 * s} ${cy + 20 * s} C ${cx - 96 * s} ${cy + 20 * s} ${cx - 96 * s} ${cy - 18 * s} ${cx - 66 * s} ${cy - 16 * s} C ${cx - 64 * s} ${cy - 46 * s} ${cx - 24 * s} ${cy - 52 * s} ${cx - 10 * s} ${cy - 30 * s} ` +
  `C ${cx + 4 * s} ${cy - 62 * s} ${cx + 60 * s} ${cy - 56 * s} ${cx + 62 * s} ${cy - 18 * s} C ${cx + 96 * s} ${cy - 22 * s} ${cx + 100 * s} ${cy + 20 * s} ${cx + 70 * s} ${cy + 20 * s} Z`;
const drop = (x, y, s = 1, col = '#74C0FC') => P(`M${x} ${y - 16 * s} C ${x + 10 * s} ${y - 2 * s} ${x + 12 * s} ${y + 6 * s} ${x} ${y + 12 * s} C ${x - 12 * s} ${y + 6 * s} ${x - 10 * s} ${y - 2 * s} ${x} ${y - 16 * s} Z`, col, sw(4.5));
const star = (x, y, r, col = '#FFE066', x2 = '') => {
  let d = '';
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r; d += `${k ? 'L' : 'M'}${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)} `; }
  return P(d + 'Z', col, x2);
};
const plain = (id, body, { det = '', g = ground(70), hi = '' } = {}) => save(id, svg({ ground: g, body, clip: '', shade: '', hi, detail: det }));

// 모래: 모래 더미 + 모래성 + 양동이와 삽
{
  const pile = P('M14 212 C 30 168 70 150 120 150 C 170 150 210 168 226 212 Z', '#F4D38A');
  save('morae', svg({
    ground: '',
    body: pile + R(72, 136, 48, 40, 4, '#F2C46D') + P('M72 136 h 10 v -10 h 10 v 10 h 8 v -10 h 10 v 10 h 10', '#F2C46D') + R(88, 152, 16, 24, 8, '#C9973F', sw(5)) +
      P('M150 120 L 196 120 L 188 176 L 158 176 Z', '#74C0FC') + P('M150 120 C 156 96 190 96 196 120', 'none', sw(5)) +
      tube('M206 186 L 222 140', 5, '#FF6B6B') + P('M196 184 L 216 192 L 210 210 L 194 202 Z', '#FF6B6B', sw(5)),
    clip: sil(pile),
    shade: shadow(200, 240, 90, 0.1),
    hi: '',
    detail: `<g fill="#C9973F" stroke="none" opacity=".6">${C(40, 200, 2.5, '')}${C(60, 190, 2.5, '')}${C(130, 196, 2.5, '')}${C(160, 200, 2.5, '')}${C(100, 204, 2.5, '')}${C(190, 206, 2.5, '')}</g>` +
      P('M150 140 H 194', 'none', `stroke="#fff" ${sw(5)} opacity=".7"`),
  }));
}

// 돌멩이: 동글동글 돌 셋
{
  const a = P('M30 196 C 22 160 50 136 86 138 C 120 140 132 168 124 194 C 116 212 40 214 30 196 Z', '#ADB5BD');
  const b = P('M118 200 C 112 166 138 144 170 146 C 204 150 218 178 208 200 C 198 214 128 216 118 200 Z', '#CED4DA');
  const c = P('M80 140 C 76 112 100 96 124 100 C 150 104 158 128 148 142 C 136 154 88 156 80 140 Z', '#B5A99A');
  save('dolmengi', svg({
    ground: ground(98, 214),
    body: a + b + c,
    clip: sil(a + b + c),
    shade: shadow(196, 220, 90, 0.13),
    hi: hl(56, 156, 5, 12, 40, 0.6) + hl(140, 160, 5, 12, 40, 0.6) + hl(98, 112, 4, 9, 40, 0.6),
    detail: `<g fill="${K}" stroke="none" opacity=".25">${C(96, 180, 3, '')}${C(174, 182, 3, '')}${C(118, 126, 2.5, '')}${C(186, 170, 2, '')}</g>`,
  }));
}

// 개나리: 휘어진 가지 + 노란 꽃(꽃잎 넷)
{
  const fl = (x, y, a = 0) => `<g ${rot(a, x, y)}>${[0, 90, 180, 270].map(t => E(x, y - 11, 6, 11, '#FFD43B', `${sw(3.5)} ${rot(t, x, y)}`)).join('')}${C(x, y, 4, '#FAB005', sw(2.5))}</g>`;
  const pts = [[60, 74, 10], [86, 60, -20], [112, 58, 30], [136, 66, 0], [44, 108, 20], [70, 112, -10], [158, 84, 25], [176, 104, -15], [190, 130, 10], [100, 92, 15], [124, 100, -25], [150, 118, 5], [58, 146, 0], [196, 160, 20]];
  save('gaenari', svg({
    ground: ground(60, 222),
    body: tube('M110 216 C 104 160 70 120 50 74', 6, '#8B5A3C') + tube('M114 216 C 120 150 150 100 182 92', 6, '#8B5A3C') + tube('M118 216 C 140 180 180 150 200 166', 5, '#8B5A3C') +
      tube('M108 216 C 100 170 80 150 56 146', 5, '#8B5A3C') + leaf(86, 150, -150, 26) + leaf(150, 150, -30, 26) + pts.map(([x, y, a]) => fl(x, y, a)).join(''),
    clip: '', shade: '', hi: '', detail: '',
  }));
}

// 소나무: 굽은 줄기 + 층층 바늘잎
{
  const tuft = (cx, cy, w, h) => P(`M${cx - w} ${cy + h * 0.3} L ${cx - w * 0.78} ${cy - h * 0.1} L ${cx - w * 0.6} ${cy + h * 0.05} L ${cx - w * 0.46} ${cy - h * 0.4} L ${cx - w * 0.22} ${cy - h * 0.15} L ${cx} ${cy - h * 0.55} L ${cx + w * 0.22} ${cy - h * 0.15} L ${cx + w * 0.46} ${cy - h * 0.4} L ${cx + w * 0.6} ${cy + h * 0.05} L ${cx + w * 0.78} ${cy - h * 0.1} L ${cx + w} ${cy + h * 0.3} C ${cx + w * 0.6} ${cy + h * 0.5} ${cx - w * 0.6} ${cy + h * 0.5} ${cx - w} ${cy + h * 0.3} Z`, '#2F9E44');
  const crown = tuft(124, 70, 56, 52) + tuft(92, 122, 62, 50) + tuft(154, 138, 58, 48);
  save('sonamu', svg({
    ground: ground(60, 222),
    body: P('M108 222 C 112 190 104 166 120 130 C 128 112 140 100 136 70 L 148 72 C 152 104 138 120 134 140 C 126 172 136 196 136 222 Z', '#B06A3B') + crown,
    clip: sil(crown),
    shade: shadow(190, 160, 70, 0.14),
    hi: '',
    detail: `<g stroke="#8CE99A" stroke-width="3.5" opacity=".8">${P('M100 64 l 12 -6 M78 116 l 14 -6 M146 132 l 14 -6')}</g>` + `<g stroke-width="3.5" opacity=".4">${P('M118 180 q 8 -4 12 2 M114 200 q 8 -4 12 2')}</g>`,
  }));
}

// 대나무: 마디 있는 줄기 셋 + 잎
{
  const stalk = (x, top, w = 22) => R(x - w / 2, top, w, 224 - top, 8, '#69DB7C') +
    [...Array(6)].map((_, k) => top + 34 + k * 34).filter(y => y < 214).map(y => R(x - w / 2 - 3, y - 3, w + 6, 7, 3, '#40C057', sw(4))).join('');
  save('daenamu', svg({
    ground: ground(80, 224),
    body: stalk(78, 40) + stalk(126, 18, 24) + stalk(170, 62) +
      leaf(126, 60, -150, 44, '#51CF66') + leaf(126, 64, -30, 48, '#51CF66') + leaf(78, 84, -160, 40, '#51CF66') + leaf(170, 104, -20, 42, '#51CF66') + leaf(170, 110, 200, 34, '#51CF66'),
    clip: '', shade: '', hi: '',
    detail: `<g stroke="#fff" stroke-width="4" opacity=".6">${P('M72 54 V 70 M120 32 V 48 M164 76 V 92')}</g>`,
  }));
}

// 단풍: 빨간 단풍잎 + 노란 잎
{
  const maple = (cx, cy, s, col, a = 0) => {
    const pts = [[0, -60], [12, -34], [34, -46], [28, -16], [58, -22], [44, 2], [62, 14], [26, 20], [30, 40], [4, 26], [0, 50], [-4, 26], [-30, 40], [-26, 20], [-62, 14], [-44, 2], [-58, -22], [-28, -16], [-34, -46], [-12, -34]];
    return P('M' + pts.map(([x, y]) => `${(cx + x * s).toFixed(1)} ${(cy + y * s).toFixed(1)}`).join(' L ') + ' Z', col, rot(a, cx, cy)) +
      tube(`M${cx} ${cy + 46 * s} L ${cx} ${cy + 84 * s}`, 4, '#A86B43').replace('<g class="tube">', `<g class="tube" ${rot(a, cx, cy)}>`);
  };
  save('danpung', svg({
    ground: ground(70),
    body: maple(160, 84, 0.8, '#FFC94D', 25) + maple(104, 112, 1.25, '#FF6B6B', -12),
    clip: '', shade: '', hi: '',
    detail: `<g stroke-width="3.5" opacity=".45" ${rot(-12, 104, 112)}>${P('M104 112 V 54 M104 112 L 70 84 M104 112 L 138 84 M104 112 L 72 128 M104 112 L 136 128')}</g>`,
  }));
}

// 호수: 산 + 물 + 오리
{
  const water = E(120, 170, 106, 44, '#74C0FC');
  save('hosu', svg({
    ground: '',
    body: P('M10 150 L 70 70 L 112 122 L 150 80 L 230 150 Z', '#B2F2BB') + P('M56 88 L 70 70 L 84 88 Z', '#FFFFFF', sw(5)) +
      E(120, 174, 116, 50, '#8CE99A') + water +
      E(150, 160, 20, 13, '#FFFFFF', sw(5)) + C(168, 146, 10, '#FFFFFF', sw(5)) + P('M176 146 L 188 150 L 176 152 Z', '#FFA94D', sw(3)),
    clip: sil(water),
    shade: `<g stroke="#fff" stroke-width="5" fill="none" opacity=".8">${P('M44 172 q 12 -8 24 0 q 12 8 24 0 M90 196 q 12 -8 24 0 q 12 8 24 0')}</g>`,
    hi: '',
    detail: C(170, 144, 2.5, K, NS) + P('M140 160 q 10 6 18 0', 'none', sw(3)) + E(36, 140, 14, 8, '#69DB7C', sw(4)) + tube('M30 140 V 120 M40 140 V 116', 3, '#40C057'),
  }));
}

// 화산: 갈색 산 + 빨간 용암 + 연기
{
  const mt = P('M14 214 L 84 84 L 156 84 L 226 214 Z', '#B07A4A');
  save('hwasan', svg({
    ground: '',
    body: P(cloudP(124, 50, 0.55), '#CED4DA') + mt +
      P('M84 84 L 156 84 L 150 98 C 144 112 138 100 134 120 C 130 146 120 150 118 130 C 116 112 108 118 104 104 C 100 92 92 102 84 98 Z', '#FF6B6B', sw(5)) +
      P('M70 112 L 58 98 L 72 100 L 66 84 L 82 96', '#FFA94D', sw(4)) + P('M176 104 L 190 92 L 186 108 L 200 102 L 186 116', '#FFA94D', sw(4)),
    clip: sil(mt),
    shade: shadow(220, 220, 100, 0.12),
    hi: '',
    detail: `<g stroke-width="4" opacity=".35">${P('M60 180 l 20 -6 M150 166 l 22 6 M100 196 l 16 -4')}</g>` + C(120, 106, 4, '#FFE066', NS) + C(140, 96, 3, '#FFE066', NS),
  }));
}

// 우주: 깜깜한 하늘 + 고리 행성 + 별
{
  const sky = C(120, 120, 104, '#3B4A78');
  save('uju', svg({
    ground: '',
    body: sky + E(124, 126, 78, 18, 'none', `stroke="${K}" ${sw(16)} ${rot(-18, 124, 126)}`) + E(124, 126, 78, 18, 'none', `stroke="#FFD8A8" ${sw(8)} ${rot(-18, 124, 126)}`) +
      C(124, 126, 44, '#FFA94D') + P('M84 114 C 104 104 144 136 166 128 C 168 138 166 146 162 152 C 140 160 104 134 84 140 C 82 132 82 122 84 114 Z', '#FF8787', NS) +
      P('M46 126 A 78 18 0 0 0 202 126', 'none', `stroke="${K}" ${sw(16)} ${rot(-18, 124, 126)}`) + P('M46 126 A 78 18 0 0 0 202 126', 'none', `stroke="#FFD8A8" ${sw(8)} ${rot(-18, 124, 126)}`),
    clip: '', shade: '', hi: hl(104, 104, 5, 12, 40, 0.6),
    detail: star(62, 66, 12) + star(178, 58, 9) + star(176, 182, 11) + star(56, 176, 7) + C(96, 48, 3, '#fff', NS) + C(150, 196, 3, '#fff', NS) + C(204, 118, 3, '#fff', NS) + C(36, 112, 3, '#fff', NS) +
      E(166, 76, 9, 9, '#ADB5BD', sw(4)) + C(163, 74, 2.5, K, NS),
  }));
}

// 사막: 모래 언덕 + 선인장 + 뜨거운 해
{
  const dune = P('M0 176 C 50 140 100 150 136 172 C 170 150 210 150 240 166 L 240 220 L 0 220 Z', '#F4D38A');
  save('samak', svg({
    ground: '',
    body: C(186, 56, 26, '#FFD43B') + P('M10 150 C 50 118 104 126 132 150 Z', '#F2C46D') + dune +
      `<g transform="translate(36 -14)">` + R(56, 96, 22, 84, 11, '#51CF66') + P('M58 140 C 40 140 34 130 34 112', 'none', `stroke="${K}" ${sw(24)}`) + P('M58 140 C 40 140 34 130 34 112', 'none', `stroke="#51CF66" ${sw(11)}`) +
      P('M76 126 C 94 126 100 116 100 100', 'none', `stroke="${K}" ${sw(24)}`) + P('M76 126 C 94 126 100 116 100 100', 'none', `stroke="#51CF66" ${sw(11)}`) + R(58, 100, 18, 78, 9, '#51CF66', NS) + '</g>',
    clip: sil(dune),
    shade: `<g stroke="#E0A84B" stroke-width="5" fill="none" opacity=".8">${P('M30 196 q 24 -10 48 0 M140 190 q 24 -10 48 0')}</g>`,
    hi: '',
    detail: `<g stroke="#FAB005" stroke-width="5">${P('M186 16 v 8 M218 26 l -6 6 M228 56 h -8 M154 26 l 6 6 M146 56 h 8 M218 86 l -6 -6')}</g>` + `<g stroke-width="3" opacity=".5" transform="translate(36 -14)">${P('M62 112 l -4 -3 M72 132 l 4 -3 M62 150 l -4 -3')}</g>`,
  }));
}

// 바람: 소용돌이 바람 줄 + 날리는 잎
plain('baram',
  tube('M20 96 C 70 96 120 96 150 92 C 186 88 190 50 164 46 C 144 44 140 66 154 70', 8, '#A5D8FF') +
  tube('M30 140 C 90 140 140 138 176 136 C 210 134 216 170 192 176 C 174 180 168 160 182 156', 8, '#74C0FC') +
  tube('M20 182 C 60 182 90 184 116 186', 8, '#A5D8FF') +
  leaf(196, 96, -30, 34, '#FFA94D') + leaf(80, 52, 20, 30, '#69DB7C') + leaf(140, 196, -10, 30, '#FF6B6B'),
  { g: '' });

// 소나기: 먹구름 + 쏟아지는 굵은 비 + 웅덩이
{
  const cl = P(cloudP(120, 74, 0.95), '#A5B4CB');
  save('sonagi', svg({
    ground: '',
    body: E(120, 212, 80, 12, '#A5D8FF', sw(5)) + `<g class="tube">${P('M60 112 l -14 40 M92 116 l -14 40 M124 116 l -14 40 M156 116 l -14 40 M188 112 l -14 40 M76 162 l -12 34 M108 166 l -12 34 M140 166 l -12 34 M172 162 l -12 34', 'none', `stroke="${K}" stroke-width="15"`)}${P('M60 112 l -14 40 M92 116 l -14 40 M124 116 l -14 40 M156 116 l -14 40 M188 112 l -14 40 M76 162 l -12 34 M108 166 l -12 34 M140 166 l -12 34 M172 162 l -12 34', 'none', 'stroke="#4DABF7" stroke-width="6"')}</g>` + cl,
    clip: sil(cl),
    shade: shadow(180, 110, 70, 0.14),
    hi: hl(70, 56, 6, 14, 60, 0.6),
    detail: `<g stroke="#fff" stroke-width="4" opacity=".8">${P('M92 212 q 8 -6 16 0 M128 210 q 8 -6 16 0')}</g>`,
  }));
}

// 태풍: 소용돌이 구름 + 휘는 나무 + 비
{
  let d = '';
  for (let t = 0; t <= 3.2 * Math.PI; t += 0.12) { const r = 10 + t * 8.5; d += `${d ? 'L' : 'M'}${(120 + r * Math.cos(t)).toFixed(1)} ${(100 + r * Math.sin(t) * 0.8).toFixed(1)} `; }
  save('taepung', svg({
    ground: ground(80, 222),
    body: P(d, 'none', `stroke="${K}" ${sw(24)}`) + P(d, 'none', `stroke="#B4C7E7" ${sw(11)}`) + C(120, 100, 12, '#E7F5FF', sw(5)) +
      tube('M46 222 C 48 196 56 180 72 170', 7, '#A86B43') + P('M72 170 C 86 150 116 150 124 164 C 120 182 90 190 72 170 Z', '#69DB7C', sw(5)),
    clip: '', shade: '', hi: '',
    detail: `<g stroke="#4DABF7" stroke-width="5">${P('M158 176 l -10 22 M184 168 l -10 22 M210 176 l -10 22 M170 200 l -6 14 M196 196 l -6 14')}</g>` +
      `<g stroke="${K}" stroke-width="4" opacity=".5">${P('M140 196 h 10 M24 150 h 18 M18 170 h 14')}</g>`,
  }));
}

// 우박: 구름 + 떨어지는 얼음 알갱이
{
  const cl = P(cloudP(120, 72, 0.95), '#CED4DA');
  const ice = (x, y, r = 11) => C(x, y, r, '#E7F5FF', sw(5)) + C(x - r * 0.35, y - r * 0.35, r * 0.3, '#fff', NS);
  save('ubak', svg({
    ground: ground(80, 222),
    body: cl + ice(66, 132) + ice(110, 146, 13) + ice(158, 130) + ice(86, 178, 10) + ice(140, 186, 12) + ice(186, 170, 10) + ice(60, 212, 9) + ice(198, 212, 9) + ice(122, 214, 9),
    clip: sil(cl),
    shade: shadow(180, 100, 70, 0.12),
    hi: hl(70, 54, 6, 14, 60, 0.6),
    detail: `<g stroke="${K}" stroke-width="3.5" opacity=".5">${P('M50 206 l -6 -4 M210 206 l 6 -4 M116 208 l -6 -4')}</g>`,
  }));
}

// 이슬: 풀잎 위 반짝이는 물방울
{
  const blade = P('M60 222 C 60 150 100 80 190 34 C 140 96 104 150 92 222 Z', '#69DB7C');
  const dew = (x, y, r) => C(x, y, r, '#D0EBFF', `stroke="${K}" ${sw(4.5)}`) + C(x - r * 0.35, y - r * 0.35, r * 0.32, '#fff', NS);
  save('iseul', svg({
    ground: ground(60, 222),
    body: P('M120 222 C 128 170 150 140 196 120 C 166 150 150 180 146 222 Z', '#8CE99A') + blade,
    clip: sil(blade), shade: '', hi: '',
    detail: P('M76 214 C 84 160 110 112 176 52', 'none', `stroke="#40C057" ${sw(3.5)}`) + dew(118, 110, 16) + dew(90, 160, 12) + dew(150, 74, 10) + dew(170, 150, 9) +
      `<g stroke="#FFD43B" stroke-width="4">${P('M140 92 l 6 -6 M152 100 l 8 0 M98 86 l -6 -6')}</g>`,
  }));
}

// 산호: 바닷속 알록달록 가지 + 작은 물고기
{
  const br = (d, col) => `<g class="tube">${P(d, 'none', `stroke="${K}" stroke-width="26"`)}${P(d, 'none', `stroke="${col}" stroke-width="13"`)}</g>`;
  save('sanho', svg({
    ground: '',
    body: R(12, 196, 216, 28, 14, '#F4D38A') +
      br('M80 204 V 150 M80 170 L 56 140 V 112 M80 150 L 104 120 V 92 M56 126 L 40 110 M104 104 L 120 86', '#FF8FAB') +
      br('M160 204 V 140 M160 160 L 184 132 V 104 M160 140 L 138 112 V 90 M184 118 L 200 100', '#FFA94D') +
      scallop(120, 204, 18, 8, 6, '#B197FC', sw(5)) +
      P('M180 52 C 190 40 214 40 222 52 L 232 44 L 230 60 L 232 74 L 222 66 C 214 78 190 76 180 66 Z', '#FFD43B', sw(5)),
    clip: '', shade: '', hi: '',
    detail: C(194, 56, 3, K, NS) + C(30, 60, 7, '#E7F5FF', sw(3.5)) + C(44, 36, 5, '#E7F5FF', sw(3)) +
      `<g fill="#fff" stroke="none" opacity=".8">${C(56, 116, 3, '')}${C(104, 98, 3, '')}${C(184, 110, 3, '')}${C(138, 96, 3, '')}</g>`,
  }));
}

/* ---------------- 탈것 ---------------- */
const veh = (id, shape, { back = '', front = '', det = '', g = ground(96, 214) } = {}) =>
  save(id, svg({ ground: g, body: back + shape + front, clip: sil(shape), shade: shadow(220, 190, 90, 0.12), hi: '', detail: det }));
const wheel = (x, y, r = 22) => C(x, y, r, '#4A3E5C') + C(x, y, r * 0.42, '#ADB5BD', sw(5));

// 오토바이: 옆모습(빨간 몸 + 헤드라이트 + 바퀴 둘)
veh('otobai', P('M66 150 C 70 120 96 108 128 110 L 150 110 C 164 110 170 124 166 140 L 160 158 L 78 162 Z', '#FF6B6B'), {
  back: tube('M168 112 L 186 72 L 204 70', 6, '#868E96') + R(84, 100, 50, 14, 7, '#4A3E5C') + tube('M182 150 L 190 104', 7, '#868E96'),
  front: wheel(58, 176, 28) + wheel(190, 176, 28) + E(200, 92, 10, 12, '#FFE066', sw(5)) + R(104, 132, 44, 12, 6, '#ADB5BD', sw(4)),
  det: `<g stroke="#ADB5BD" stroke-width="5" opacity=".9">${P('M20 164 h 18 M14 182 h 16')}</g>`,
});

// 지하철: 굴 속에서 다가오는 앞모습
{
  const train = R(56, 62, 128, 140, 26, '#E7F5FF');
  save('jihacheol', svg({
    ground: '',
    body: P('M6 222 L 6 120 C 6 50 60 14 120 14 C 180 14 234 50 234 120 L 234 222 Z', '#4A5878') + P('M24 222 L 24 124 C 24 66 70 32 120 32 C 170 32 216 66 216 124 L 216 222 Z', '#2C3554', NS) +
      tube('M40 222 L 86 196 M200 222 L 154 196', 6, '#ADB5BD') + train +
      R(72, 80, 96, 50, 12, '#74C0FC', sw(6)) + R(56, 140, 128, 16, 0, '#69DB7C', sw(5)) + C(84, 176, 9, '#FFE066', sw(4)) + C(156, 176, 9, '#FFE066', sw(4)) + R(104, 168, 32, 18, 5, '#ADB5BD', sw(4)),
    clip: sil(train), shade: shadow(220, 200, 80, 0.12),
    hi: hl(84, 94, 5, 14, 30, 0.7),
    detail: P('M120 80 V 130', 'none', sw(4)) + `<g stroke="#FFE066" stroke-width="5" opacity=".7">${P('M70 190 l -30 18 M170 190 l 30 18')}</g>`,
  }));
}

// 요트: 하얀 매끈한 배 + 줄무늬 큰 돛 + 물결
veh('yoteu', P('M24 160 L 216 160 C 204 184 180 196 150 196 L 60 196 C 44 196 32 182 24 160 Z', '#FFFFFF'), {
  back: tube('M112 162 V 22', 5, '#868E96') + P('M118 26 C 160 60 182 110 186 150 L 118 150 Z', '#FFFFFF') + P('M106 40 C 78 80 62 120 58 150 L 106 150 Z', '#74C0FC') +
    P('M112 22 L 136 30 L 112 38 Z', '#FF6B6B', sw(4)),
  front: R(24, 160, 192, 10, 0, '#5C7CFA', sw(5)) + C(170, 178, 6, '#D0EBFF', sw(3.5)),
  det: `<g stroke="#5C9BF5" stroke-width="5">${P('M122 70 C 140 90 150 108 156 128 M122 100 C 132 112 138 124 142 136')}</g>` +
    `<g stroke="#4DABF7" stroke-width="5" opacity=".7">${P('M10 214 q 18 -10 36 0 q 18 10 36 0 q 18 -10 36 0 q 18 10 36 0 q 18 -10 36 0 q 18 10 36 0')}</g>`,
  g: '',
});

// 크레인: 노란 탑 + 긴 팔 + 갈고리와 짐
save('keurein', svg({
  ground: ground(60, 222),
  body: R(60, 40, 26, 176, 3, '#FFD43B') + R(20, 34, 206, 20, 3, '#FFD43B') + R(30, 54, 30, 24, 3, '#868E96') + R(52, 196, 42, 24, 4, '#868E96') +
    P('M73 34 L 73 12', 'none', sw(6)) + P('M73 12 L 26 34 M73 12 L 210 34', 'none', `stroke="${K}" ${sw(4)}`) + R(88, 52, 26, 22, 4, '#74C0FC', sw(5)) +
    P('M180 54 V 132', 'none', `stroke="${K}" ${sw(4)}`) + P('M180 132 C 168 132 168 150 180 150', 'none', sw(6)) + R(150, 152, 60, 40, 4, '#FF8787'),
  clip: '', shade: '', hi: '',
  detail: `<g stroke-width="3.5" opacity=".55">${P('M60 64 L 86 90 M86 64 L 60 90 M60 100 L 86 126 M86 100 L 60 126 M60 136 L 86 162 M86 136 L 60 162 M60 172 L 86 196 M86 172 L 60 196')}${P('M100 34 L 112 54 M124 34 L 136 54 M148 34 L 160 54 M172 34 L 184 54 M196 34 L 208 54')}</g>` +
    P('M150 166 H 210', 'none', `${sw(3.5)} opacity=".5"`),
}));

report();
