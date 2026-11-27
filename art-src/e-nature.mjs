// 식물·자연
import { svg, save, report, E, C, P, R, tube, scallop, rot, sw, NS, K, ground, shadow, hl, eyes, cheeks, smile, face, sil } from './lib.mjs';

const leaf = (x, y, a, len = 36, col = '#69DB7C') =>
  P(`M${x} ${y} C ${x + len * 0.3} ${y - len * 0.45} ${x + len * 0.8} ${y - len * 0.45} ${x + len} ${y} C ${x + len * 0.8} ${y + len * 0.4} ${x + len * 0.3} ${y + len * 0.4} ${x} ${y} Z`, col, `${sw(6)} ${rot(a, x, y)}`);
function starPath(cx, cy, ro, ri, n = 5, bend = 1) {
  let d = '';
  for (let k = 0; k < n * 2; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / n, r = k % 2 ? ri : ro;
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    if (!k) { d += `M${x.toFixed(1)} ${y.toFixed(1)}`; continue; }
    const am = a - Math.PI / (2 * n), rm = (k % 2 ? (ro + ri) / 2 : (ro + ri) / 2) * bend;
    d += ` Q ${(cx + rm * Math.cos(am)).toFixed(1)} ${(cy + rm * Math.sin(am)).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  const a0 = -Math.PI / 2 - Math.PI / (2 * n), rm = ((ro + ri) / 2) * bend;
  return d + ` Q ${(cx + rm * Math.cos(a0)).toFixed(1)} ${(cy + rm * Math.sin(a0)).toFixed(1)} ${cx} ${(cy - ro).toFixed(1)} Z`;
}

// 꽃
{
  const petals = [0, 72, 144, 216, 288].map(a => E(120, 62, 26, 32, '#FF9FCB', rot(a, 120, 92))).join('');
  save('kkot', svg({
    ground: ground(50),
    body: tube('M120 120 C 118 160 122 190 120 216', 7, '#69DB7C') + leaf(120, 176, -30, 44) + leaf(120, 192, 210, 40) + petals + C(120, 92, 22, '#FFD43B'),
    clip: sil(petals),
    shade: shadow(170, 130, 50, 0.1),
    hi: hl(98, 50, 5, 10, 20, 0.6),
    detail: `<g fill="#F59F00" stroke="none" opacity=".6">${C(112, 86, 3, '#F59F00')}${C(126, 90, 3, '#F59F00')}${C(118, 100, 3, '#F59F00')}</g>`,
  }));
}

// 나무
{
  const crown = scallop(120, 92, 70, 9, 16, '#69DB7C', '', 62);
  save('namu', svg({
    ground: ground(62),
    body: P('M104 140 L 98 214 L 142 214 L 136 140 Z', '#A86B43') + P('M118 176 L 96 156 M124 168 L 146 150', 'none', sw(7)) + crown,
    clip: sil(crown),
    shade: shadow(190, 150, 80, 0.13),
    hi: hl(80, 64, 10, 18, 35, 0.55),
    detail: `<g stroke-width="4" opacity=".45">${P('M110 196 q 6 -8 0 -16 M128 186 q -4 -6 0 -12')}</g>` + `<g fill="#40C057" stroke="none" opacity=".5">${C(96, 100, 10, '#40C057')}${C(140, 76, 9, '#40C057')}${C(150, 116, 8, '#40C057')}</g>`,
  }));
}

// 나뭇잎
{
  const leafS = P('M120 30 C 176 58 194 128 132 196 C 120 206 116 206 108 196 C 46 128 64 58 120 30 Z', '#8CE99A');
  save('namunnip', svg({
    ground: ground(48),
    body: tube('M120 196 L 124 226', 6, '#A86B43') + leafS,
    clip: sil(leafS),
    shade: shadow(196, 170, 80, 0.12),
    hi: hl(92, 82, 7, 18, 25, 0.6),
    detail: `<g stroke-width="4" opacity=".55">${P('M120 46 V 196 M120 90 L 96 74 M120 90 L 144 74 M120 124 L 90 104 M120 124 L 150 104 M120 158 L 96 140 M120 158 L 144 140')}</g>`,
  }));
}

// 해바라기
{
  let petals = '';
  for (let k = 0; k < 14; k++) petals += E(120, 34, 13, 26, '#FFD43B', rot(k * (360 / 14), 120, 86));
  save('haebaragi', svg({
    ground: ground(50),
    body: tube('M120 120 V 218', 9, '#69DB7C') + leaf(120, 170, -25, 50) + leaf(120, 190, 205, 46) + petals + C(120, 86, 32, '#A86B43'),
    clip: sil(C(120, 86, 32, '')),
    shade: shadow(150, 110, 30, 0.15),
    hi: '',
    detail: `<g fill="#6B4226" stroke="none" opacity=".7">${[[108, 76], [124, 72], [136, 84], [112, 92], [128, 96], [118, 106], [104, 100]].map(([x, y]) => C(x, y, 3.5, '#6B4226')).join('')}</g>`,
  }));
}

// 튤립
{
  const cup = P('M82 60 C 78 100 90 128 120 130 C 150 128 162 100 158 60 L 140 82 L 120 52 L 100 82 Z', '#FF6B6B');
  save('tyullip', svg({
    ground: ground(50),
    body: tube('M120 128 V 216', 7, '#69DB7C') + P('M118 216 C 84 200 70 170 76 136 C 96 156 110 178 118 200 Z', '#69DB7C') +
      P('M122 216 C 156 200 170 170 164 136 C 144 156 130 178 122 200 Z', '#69DB7C') + cup + P('M100 82 L 120 52 L 140 82 C 136 104 104 104 100 82 Z', '#FF8787', sw(5)),
    clip: sil(cup),
    shade: shadow(170, 130, 50, 0.14),
    hi: hl(94, 84, 5, 14, 10, 0.6),
    detail: '',
  }));
}

// 장미
{
  const head = C(120, 82, 46, '#FF6B6B');
  save('jangmi', svg({
    ground: ground(50),
    body: tube('M120 120 C 116 160 124 190 120 218', 7, '#40C057') + leaf(120, 156, -35, 42, '#69DB7C') + leaf(120, 182, 215, 40, '#69DB7C') +
      P('M114 170 l -8 -4 M126 196 l 8 -4', 'none', sw(5)) + head,
    clip: sil(head),
    shade: shadow(160, 120, 40, 0.15),
    hi: hl(92, 62, 5, 10, 30, 0.55),
    detail: `<g stroke-width="5">${P('M120 82 m -8 0 a 8 8 0 1 1 16 0 a 16 16 0 1 1 -32 4 M98 102 C 110 116 140 114 150 96 M84 74 C 88 54 108 42 128 46 M142 52 C 160 62 166 82 160 98')}</g>`,
  }));
}

// 선인장
{
  const cactus = P('M100 196 V 70 C 100 44 140 44 140 70 V 196 Z', '#69DB7C') + P('M100 140 H 76 C 62 140 58 130 58 118 V 96 C 58 84 76 84 76 96 V 120 H 100', '#69DB7C') +
    P('M140 120 H 164 C 178 120 182 110 182 98 V 82 C 182 70 164 70 164 82 V 102 H 140', '#69DB7C');
  save('seoninjang', svg({
    ground: ground(54),
    body: cactus + P('M78 190 H 162 L 152 226 H 88 Z', '#E8875A') + R(72, 180, 96, 18, 6, '#F4A27A') + scallop(120, 46, 12, 6, 5, '#FF9FCB', sw(5)),
    clip: sil(cactus),
    shade: R(122, 40, 40, 160, 0, K, 'opacity=".1"'),
    hi: hl(110, 80, 4, 14, 0, 0.6),
    detail: `<g stroke-width="3.5">${P('M112 84 l -6 -4 M128 100 l 6 -4 M112 120 l -6 -4 M128 140 l 6 -4 M112 160 l -6 -4 M66 104 l -6 -2 M174 90 l 6 -2')}</g>` + C(120, 46, 4, '#FFE066', NS),
  }));
}

// 버섯: 빨간 갓 + 흰 점
{
  const cap = P('M30 120 C 30 60 72 36 120 36 C 168 36 210 60 210 120 C 180 132 60 132 30 120 Z', '#FF6B6B');
  save('beoseot', svg({
    ground: ground(54),
    body: P('M92 122 C 88 160 84 196 92 210 C 108 218 132 218 148 210 C 156 196 152 160 148 122 Z', '#FFF6EC') + cap,
    clip: sil(cap),
    shade: shadow(200, 140, 70, 0.13),
    hi: hl(66, 74, 6, 14, 40, 0.5),
    detail: `<g fill="#FFFFFF" stroke="none">${C(120, 60, 13, '#fff')}${C(74, 90, 11, '#fff')}${C(166, 88, 11, '#fff')}${C(150, 56, 7, '#fff')}${C(92, 56, 6, '#fff')}</g>`,
  }));
}

// 도토리
{
  const nut = P('M70 104 C 70 160 96 204 120 210 C 144 204 170 160 170 104 Z', '#D9A066');
  save('dotori', svg({
    ground: ground(46),
    body: nut + P('M60 108 C 56 72 88 52 120 52 C 152 52 184 72 180 108 C 150 120 90 120 60 108 Z', '#8B5A3C') + tube('M120 54 C 120 42 126 34 134 30', 6, '#8B5A3C'),
    clip: sil(nut),
    shade: shadow(190, 200, 80, 0.13),
    hi: hl(92, 140, 6, 18, 10, 0.6),
    detail: `<g stroke-width="3" opacity=".5">${P('M74 92 l 10 -10 M94 96 l 12 -14 M116 96 l 12 -14 M138 96 l 12 -14 M158 94 l 10 -10 M84 74 l 10 -8 M106 68 l 10 -8 M128 68 l 10 -8 M150 72 l 8 -6')}</g>`,
  }));
}

// 새싹
save('saessak', svg({
  ground: '',
  body: P('M40 214 C 50 182 90 172 120 172 C 150 172 190 182 200 214 Z', '#A86B43') + tube('M120 178 C 120 150 118 132 120 116', 7, '#69DB7C') +
    P('M120 118 C 108 80 70 74 52 84 C 62 112 92 124 120 118 Z', '#8CE99A') + P('M120 112 C 132 72 170 64 190 74 C 182 104 150 120 120 112 Z', '#8CE99A'),
  hi: hl(74, 88, 4, 10, 60, 0.6),
  detail: `<g stroke-width="3.5" opacity=".5">${P('M118 116 C 100 100 84 92 66 88 M122 110 C 142 92 160 84 178 80')}</g>` + `<g fill="#6B4226" stroke="none" opacity=".45">${C(80, 200, 4, '')}${C(150, 196, 4, '')}${C(118, 206, 3, '')}</g>`,
}));

// 해: 햇살 + 얼굴
{
  let rays = '';
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6, x1 = 120 + 74 * Math.cos(a), y1 = 116 + 74 * Math.sin(a), x2 = 120 + 100 * Math.cos(a), y2 = 116 + 100 * Math.sin(a);
    rays += `M${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} `;
  }
  const sun = C(120, 116, 62, '#FFD43B');
  save('hae', svg({
    ground: '',
    body: tube(rays, 8, '#FFA94D') + sun,
    clip: sil(sun),
    shade: shadow(186, 170, 80, 0.1),
    hi: hl(88, 84, 9, 16, 40, 0.6),
    detail: face(120, 110, { gap: 24, cheekCol: '#FF8787' }),
  }));
}

// 달: 초승달 + 별
{
  const moon = P('M150 30 C 92 30 56 76 60 128 C 64 178 108 214 162 206 C 118 190 96 150 100 112 C 104 72 124 44 150 30 Z', '#FFE066');
  save('dal', svg({
    ground: '',
    body: moon + P(starPath(184, 70, 18, 8), '#FFD43B', sw(5)) + P(starPath(176, 156, 12, 5), '#FFD43B', sw(4)),
    clip: sil(moon),
    shade: shadow(40, 190, 80, 0.1),
    hi: hl(80, 104, 6, 18, 10, 0.6),
    detail: P('M78 116 Q 86 122 94 116', 'none', sw(4.5)) + E(84, 132, 8, 5, '#FF9FB8', `${NS} opacity=".6"`) + smile(92, 146, 6, 4) +
      P('M66 98 Q 74 104 82 98', 'none', sw(4.5)),
  }));
}

// 별
{
  const star = P(starPath(120, 124, 96, 44, 5, 1.02), '#FFD43B');
  save('byeol', svg({
    ground: '',
    body: star + P(starPath(206, 40, 14, 6, 4), '#FFE066', sw(4)) + P(starPath(34, 196, 12, 5, 4), '#FFE066', sw(4)),
    clip: sil(star),
    shade: shadow(196, 200, 90, 0.12),
    hi: hl(104, 74, 5, 14, 15, 0.7),
    detail: '',
  }));
}

// 구름
{
  const cloud = P('M50 160 C 24 160 22 120 50 116 C 46 84 86 70 104 92 C 116 56 170 56 176 98 C 210 94 220 140 192 160 Z', '#F1F3FF');
  save('gureum', svg({
    ground: ground(70, 210, '#4DABF7', 0.15),
    body: cloud,
    clip: sil(cloud),
    shade: shadow(160, 220, 90, 0.08),
    hi: hl(92, 98, 8, 14, 60, 0.9),
    detail: '',
  }));
}

// 비: 먹구름 + 빗방울
{
  const cloud = P('M50 116 C 24 116 22 80 50 76 C 46 46 86 34 104 54 C 116 20 170 20 176 60 C 210 56 220 100 192 116 Z', '#CED4DA');
  const drop = (x, y) => P(`M${x} ${y} C ${x - 10} ${y + 16} ${x - 12} ${y + 26} ${x} ${y + 28} C ${x + 12} ${y + 26} ${x + 10} ${y + 16} ${x} ${y} Z`, '#74C0FC', sw(5));
  save('bi', svg({
    ground: '',
    body: drop(64, 138) + drop(110, 156) + drop(156, 136) + drop(88, 190) + drop(140, 192) + drop(190, 172) + cloud,
    clip: sil(cloud),
    shade: shadow(150, 170, 80, 0.12),
    hi: hl(92, 62, 7, 12, 60, 0.7),
    detail: '',
  }));
}

// 눈: 눈송이
{
  const arm = a => `M120 120 L ${(120 + 84 * Math.cos(a)).toFixed(1)} ${(120 + 84 * Math.sin(a)).toFixed(1)} ` +
    `M${(120 + 52 * Math.cos(a)).toFixed(1)} ${(120 + 52 * Math.sin(a)).toFixed(1)} L ${(120 + 52 * Math.cos(a) + 20 * Math.cos(a + 0.9)).toFixed(1)} ${(120 + 52 * Math.sin(a) + 20 * Math.sin(a + 0.9)).toFixed(1)} ` +
    `M${(120 + 52 * Math.cos(a)).toFixed(1)} ${(120 + 52 * Math.sin(a)).toFixed(1)} L ${(120 + 52 * Math.cos(a) + 20 * Math.cos(a - 0.9)).toFixed(1)} ${(120 + 52 * Math.sin(a) + 20 * Math.sin(a - 0.9)).toFixed(1)} `;
  let d = ''; for (let k = 0; k < 6; k++) d += arm(-Math.PI / 2 + (k * Math.PI) / 3);
  save('nun', svg({
    ground: '',
    body: tube(d, 9, '#D0EBFF') + C(120, 120, 16, '#E7F5FF') + C(34, 40, 9, '#E7F5FF', sw(5)) + C(208, 196, 11, '#E7F5FF', sw(5)) + C(200, 46, 7, '#E7F5FF', sw(4)) + C(40, 200, 7, '#E7F5FF', sw(4)),
    hi: '',
    detail: '',
  }));
}

// 무지개
{
  const cols = ['#FF6B6B', '#FFA94D', '#FFD43B', '#69DB7C', '#74C0FC', '#5C7CFA', '#B197FC'];
  const bands = cols.map((c, i) => `<path d="M${30 + i * 9} 170 A ${90 - i * 9} ${90 - i * 9} 0 0 1 ${210 - i * 9} 170" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="butt"/>`).join('');
  save('mujigae', svg({
    ground: '',
    body: `<path d="M25.5 170 A 94.5 94.5 0 0 1 214.5 170 L 151.5 170 A 31.5 31.5 0 0 0 88.5 170 Z" fill="#fff"/>` + bands.replace(/stroke="#/g, 'stroke-linejoin="round" stroke="#') +
      `<path d="M25.5 170 A 94.5 94.5 0 0 1 214.5 170 L 151.5 170 A 31.5 31.5 0 0 0 88.5 170 Z" fill="none"/>` +
      scallop(42, 176, 30, 7, 8, '#FFFFFF', '', 18) + scallop(198, 176, 30, 7, 8, '#FFFFFF', '', 18),
    hi: '',
    detail: '',
  }));
}

// 눈사람
{
  const s2 = C(120, 164, 52, '#FFFFFF'), s1 = C(120, 86, 40, '#FFFFFF');
  save('nunsaram', svg({
    ground: ground(60),
    body: tube('M74 150 L 40 126 M166 150 L 200 126', 5, '#A86B43') + s2 + s1 +
      P('M78 108 C 96 122 144 122 162 108 L 166 124 C 144 136 96 136 74 124 Z', '#FF6B6B') + P('M140 124 L 150 162 L 166 158 L 158 124 Z', '#FF6B6B', sw(6)) +
      R(88, 34, 64, 14, 4, '#5C7CFA') + R(98, 6, 44, 34, 6, '#5C7CFA'),
    clip: sil(s2 + s1),
    shade: shadow(190, 190, 76, 0.1),
    hi: hl(100, 62, 6, 12, 40, 0.8),
    detail: eyes(104, 136, 80, 0.85) + P('M120 90 L 146 96 L 120 100 Z', '#FFA94D', sw(4)) + cheeks(94, 146, 98, 0.7) + C(120, 154, 5, K, NS) + C(120, 176, 5, K, NS),
  }));
}

// 산: 봉우리 둘 + 눈 덮인 꼭대기
{
  const m1 = P('M14 206 L 96 70 L 178 206 Z', '#69DB7C'), m2 = P('M100 206 L 162 104 L 226 206 Z', '#8CE99A');
  save('san', svg({
    ground: '',
    body: m2 + m1 + P('M72 110 L 96 70 L 120 110 L 108 102 L 96 114 L 84 102 Z', '#FFFFFF', sw(6)) + P('M146 130 L 162 104 L 178 130 L 170 126 L 162 134 L 154 126 Z', '#FFFFFF', sw(6)),
    clip: sil(m1 + m2),
    shade: P('M96 70 L 178 206 L 120 206 Z', K, 'opacity=".1"'),
    hi: '',
    detail: `<g fill="#40C057" stroke="none" opacity=".6">${C(70, 170, 9, '')}${C(92, 180, 8, '')}${C(176, 180, 9, '')}</g>`,
  }));
}

// 바다: 수평선 + 물결
{
  const sea = R(16, 70, 208, 140, 28, '#74C0FC');
  save('bada', svg({
    ground: '',
    body: sea,
    clip: sil(sea),
    shade: R(10, 60, 220, 44, 0, '#D0EBFF') + `<g fill="none" stroke-width="8" stroke-linecap="round">` +
      `<path d="M30 132 q 20 -14 40 0 q 20 14 40 0 q 20 -14 40 0 q 20 14 40 0 q 20 -14 40 0" stroke="#fff" opacity=".8"/>` +
      `<path d="M10 170 q 20 -14 40 0 q 20 14 40 0 q 20 -14 40 0 q 20 14 40 0 q 20 -14 40 0 q 20 14 40 0" stroke="#4DABF7"/></g>` +
      shadow(220, 230, 80, 0.12),
    hi: '',
    detail: P('M16 104 H 224', 'none', sw(4)) + P('M150 80 q 6 -8 12 0 q 6 -8 12 0', 'none', sw(3.5)) + P('M60 88 q 5 -6 10 0 q 5 -6 10 0', 'none', sw(3.5)),
  }));
}

// 얼음: 각얼음
{
  const top = P('M60 74 L 130 48 L 196 80 L 126 106 Z', '#E7F5FF'), left = P('M60 74 L 126 106 L 124 196 L 58 162 Z', '#A5D8FF'), right = P('M126 106 L 196 80 L 192 168 L 124 196 Z', '#74C0FC');
  save('eoreum', svg({
    ground: ground(70),
    body: left + right + top,
    clip: sil(left + right + top),
    shade: '',
    hi: P('M74 92 L 74 140', 'none', `stroke="#fff" ${sw(8)} opacity=".8"`) + P('M140 124 L 180 108', 'none', `stroke="#fff" ${sw(6)} opacity=".6"`) + C(150, 70, 6, '#fff', 'opacity=".8"'),
    detail: '',
  }));
}

// 번개: 먹구름 + 번개
{
  const cloud = P('M50 100 C 24 100 22 64 50 60 C 46 30 86 18 104 38 C 116 4 170 4 176 44 C 210 40 220 84 192 100 Z', '#ADB5BD');
  save('beongae', svg({
    ground: '',
    body: P('M124 82 L 82 160 L 116 160 L 96 226 L 164 128 L 128 128 L 152 82 Z', '#FFD43B') + cloud,
    clip: sil(cloud),
    shade: shadow(150, 150, 70, 0.14),
    hi: hl(90, 48, 7, 12, 60, 0.6),
    detail: '',
  }));
}

// 파도: 말려 오는 큰 물결
{
  const wave = P('M20 206 C 30 150 60 92 118 70 C 172 50 220 76 214 118 C 208 150 176 152 166 130 C 160 114 172 102 186 108 C 182 92 160 86 140 96 C 108 112 98 158 108 206 Z', '#4DABF7');
  save('pado', svg({
    ground: '',
    body: R(10, 196, 220, 22, 11, '#74C0FC') + wave + scallop(196, 104, 18, 6, 6, '#FFFFFF', sw(5), 12),
    clip: sil(wave),
    shade: P('M40 206 C 50 160 76 112 122 92', 'none', `stroke="#fff" ${sw(10)} opacity=".55"`),
    hi: '',
    detail: '',
  }));
}

// 지구
{
  const globe = C(120, 120, 88, '#74C0FC');
  save('jigu', svg({
    ground: '',
    body: globe,
    clip: sil(globe),
    shade: P('M64 70 C 84 62 100 76 96 92 C 92 108 70 104 66 124 C 62 140 44 136 38 120 C 34 100 46 78 64 70 Z', '#69DB7C', `stroke="${K}" ${sw(5)}`) +
      P('M128 52 C 150 44 176 58 182 80 C 168 84 150 76 140 86 C 130 94 116 82 118 66 Z', '#69DB7C', `stroke="${K}" ${sw(5)}`) +
      P('M120 140 C 140 128 170 134 180 152 C 184 172 162 190 142 184 C 124 178 112 160 120 140 Z', '#69DB7C', `stroke="${K}" ${sw(5)}`) +
      shadow(210, 200, 110, 0.14),
    hi: hl(76, 70, 8, 18, 40, 0.6),
    detail: '',
  }));
}

report();
