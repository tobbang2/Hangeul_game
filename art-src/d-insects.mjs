// 곤충·작은 생물
import { svg, save, report, E, C, P, R, tube, rot, sw, NS, K, ground, shadow, hl, eyes, cheeks, smile, face, sil } from './lib.mjs';

const eye1 = (x, y, s = 1) => E(x, y, 7.5 * s, 9.5 * s, K, NS) + C(x + 2.5 * s, y - 4 * s, 3 * s, '#fff', NS);
const antenna = (x1, y1, x2, y2, cx, cy, col) => P(`M${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`, 'none', sw(5)) + C(x2, y2, 7, col, sw(5));
const wingCol = '#E7F5FF';

// 꿀벌
{
  const bodyS = E(120, 140, 64, 58, '#FFD43B');
  save('kkulbeol', svg({
    ground: ground(60),
    body: E(80, 76, 32, 22, wingCol, `${sw(6)} ${rot(-30, 80, 76)}`) + E(160, 76, 32, 22, wingCol, `${sw(6)} ${rot(30, 160, 76)}`) +
      antenna(104, 90, 88, 52, 92, 70, '#4A3E5C') + antenna(136, 90, 152, 52, 148, 70, '#4A3E5C') +
      P('M110 196 L 120 214 L 130 196 Z', '#4A3E5C', sw(5)) + bodyS,
    clip: sil(bodyS),
    shade: R(40, 152, 160, 16, 0, '#4A3E5C', 'opacity=".9"') + R(40, 180, 160, 16, 0, '#4A3E5C', 'opacity=".9"') + shadow(190, 170, 70, 0.12),
    hi: hl(82, 112, 8, 14, 35, 0.6),
    detail: face(120, 116, { gap: 20 }),
  }));
}

// 개미: 옆모습 세 마디
{
  const col = '#C0563B';
  const parts = E(188, 120, 30, 28, col) + E(136, 132, 22, 18, col) + E(72, 142, 42, 34, col);
  save('gaemi', svg({
    ground: ground(84),
    body: P('M70 164 L 56 200 L 44 206 M96 164 L 100 202 L 112 210 M130 146 L 136 196 L 148 204 M146 146 L 168 190 L 182 196', 'none', sw(6)) +
      antenna(196, 96, 214, 54, 200, 68, col) + antenna(180, 94, 176, 52, 178, 70, col) + parts,
    clip: sil(parts),
    shade: shadow(120, 196, 70, 0.14),
    hi: hl(56, 124, 7, 12, 60, 0.6) + hl(180, 104, 5, 9, 40, 0.6),
    detail: eye1(196, 116, 0.85) + E(208, 132, 6, 4, '#FF9FB8', `${NS} opacity=".6"`) + smile(198, 134, 6, 3.5),
  }));
}

// 거미: 줄에 매달림
{
  const bodyS = E(120, 140, 50, 46, '#9775FA');
  const legL = ['M78 124 C 56 106 42 104 30 118', 'M74 140 C 50 132 36 140 28 156', 'M76 154 C 56 162 46 178 44 196', 'M86 168 C 74 182 72 198 76 214'];
  const legs = legL.map(d => tube(d, 6, '#9775FA')).join('') + legL.map(d => tube(d.replace(/(\d+(\.\d+)?) (\d+(\.\d+)?)/g, (m, x, _a, y) => `${240 - +x} ${y}`), 6, '#9775FA')).join('');
  save('geomi', svg({
    ground: ground(66),
    body: P('M120 8 V 94', 'none', `stroke="${K}" ${sw(3)}`) + legs + bodyS,
    clip: sil(bodyS),
    shade: shadow(180, 180, 70, 0.12),
    hi: hl(92, 116, 7, 12, 35, 0.6),
    detail: face(120, 136, { gap: 18 }),
  }));
}

// 애벌레
{
  const segs = [[40, 170, 22], [74, 160, 25], [108, 146, 27], [142, 138, 28]].map(([x, y, r]) => C(x, y, r, '#8CE99A')).join('');
  const headS = C(180, 116, 38, '#A9E34B');
  save('aebeolle', svg({
    ground: ground(84),
    body: antenna(166, 82, 152, 44, 156, 60, '#FF6B6B') + antenna(194, 82, 208, 44, 204, 60, '#FF6B6B') +
      [[40, 192], [74, 186], [108, 174], [142, 166]].map(([x, y]) => E(x, y, 7, 6, '#69DB7C', sw(5))).join('') + segs + headS,
    clip: sil(segs + headS),
    shade: shadow(160, 200, 70, 0.1),
    hi: hl(166, 96, 6, 11, 35, 0.6),
    detail: face(180, 112, { gap: 14, s: 0.9 }) + `<g fill="#FFE066" stroke="none">${C(74, 146, 5, '#FFE066')}${C(108, 130, 5, '#FFE066')}${C(142, 120, 5, '#FFE066')}</g>`,
  }));
}

// 달팽이
{
  const shellS = C(136, 112, 54, '#E599F7');
  save('dalpaengi', svg({
    ground: ground(84),
    body: P('M30 190 C 30 150 50 132 74 132 C 92 132 98 150 104 170 L 196 172 C 206 172 210 190 196 194 L 44 196 C 34 196 30 194 30 190 Z', '#FFE3C2') +
      tube('M56 136 L 46 92 M74 134 L 80 90', 5, '#FFE3C2') + C(46, 88, 7, '#FFE3C2', sw(5)) + C(80, 86, 7, '#FFE3C2', sw(5)) + shellS,
    clip: sil(shellS),
    shade: shadow(190, 160, 60, 0.12),
    hi: hl(110, 84, 7, 14, 40, 0.6),
    detail: P('M136 112 m -6 0 a 6 6 0 1 1 12 0 a 14 14 0 1 1 -28 0 a 24 24 0 1 1 48 0 a 36 36 0 1 1 -72 0', 'none', `${sw(5)} opacity=".55"`) +
      eye1(58, 156, 0.8) + eye1(82, 156, 0.8) + E(50, 174, 7, 4.5, '#FF9FB8', `${NS} opacity=".6"`) + smile(70, 176, 6, 3.5),
  }));
}

// 잠자리: 위에서 본 모습
{
  const headS = C(120, 66, 30, '#4DABF7');
  save('jamjari', svg({
    ground: ground(40),
    body: E(78, 92, 50, 14, wingCol, `${sw(5)} ${rot(-12, 78, 92)}`) + E(162, 92, 50, 14, wingCol, `${sw(5)} ${rot(12, 162, 92)}`) +
      E(80, 120, 44, 12, wingCol, `${sw(5)} ${rot(14, 80, 120)}`) + E(160, 120, 44, 12, wingCol, `${sw(5)} ${rot(-14, 160, 120)}`) +
      tube('M120 110 V 214', 12, '#4DABF7') + E(120, 104, 16, 18, '#4DABF7') + headS + C(98, 52, 14, '#74C0FC', sw(5)) + C(142, 52, 14, '#74C0FC', sw(5)),
    clip: sil(headS),
    shade: '',
    hi: hl(104, 40, 3, 5, 30, 0.6),
    detail: E(98, 52, 6.5, 8, K, NS) + E(142, 52, 6.5, 8, K, NS) + C(100, 49, 2.6, '#fff', NS) + C(144, 49, 2.6, '#fff', NS) +
      cheeks(100, 140, 76, 0.7) + smile(120, 78, 7, 3.5) + `<g stroke-width="3" opacity=".4">${P('M114 140 h12 M114 160 h12 M114 180 h12 M114 200 h12')}</g>`,
  }));
}

// 매미: 투명한 날개를 지붕처럼
{
  const bodyS = E(120, 124, 38, 58, '#8C7A5B');
  save('maemi', svg({
    ground: ground(56),
    body: P('M120 90 C 76 100 54 160 66 206 C 90 196 108 160 118 120 Z', '#E7F5FF', `${sw(5)} opacity=".95"`) +
      P('M120 90 C 164 100 186 160 174 206 C 150 196 132 160 122 120 Z', '#E7F5FF', `${sw(5)} opacity=".95"`) + bodyS +
      E(120, 70, 50, 26, '#A89466') + C(76, 66, 13, '#8C7A5B') + C(164, 66, 13, '#8C7A5B'),
    clip: sil(bodyS),
    shade: shadow(160, 170, 50, 0.12),
    hi: hl(98, 62, 5, 9, 60, 0.6),
    detail: eye1(76, 66, 0.9) + eye1(164, 66, 0.9) + smile(120, 80, 8, 3.5) + cheeks(100, 140, 84, 0.7) +
      `<g stroke-width="3" opacity=".45">${P('M92 130 L 76 180 M100 150 L 92 190 M148 130 L 164 180 M140 150 L 148 190')}</g>`,
  }));
}

// 딱정벌레: 반짝이는 등딱지
{
  const shellS = E(120, 140, 62, 66, '#5C7CFA');
  save('ttakjeongbeolle', svg({
    ground: ground(66),
    body: P('M66 116 L 38 100 M62 146 L 32 150 M66 176 L 40 196 M174 116 L 202 100 M178 146 L 208 150 M174 176 L 200 196', 'none', sw(7)) +
      antenna(104, 60, 82, 26, 88, 44, '#5C7CFA') + antenna(136, 60, 158, 26, 152, 44, '#5C7CFA') +
      E(120, 74, 38, 28, '#4263EB') + shellS,
    clip: sil(shellS),
    shade: shadow(186, 190, 76, 0.16) + E(96, 110, 12, 26, '#fff', `${rot(20, 96, 110)} opacity=".45"`) + E(146, 110, 8, 18, '#fff', `${rot(-20, 146, 110)} opacity=".3"`),
    hi: '',
    detail: P('M120 80 V 204', 'none', sw(5)) + face(120, 70, { gap: 16, s: 0.85, mouth: 'smile', mouthY: 14 }).replace(/#FF9FB8/g, '#FFB3D9'),
  }));
}

// 사슴벌레: 큰 턱
{
  const shellS = E(120, 150, 56, 60, '#9C6644');
  save('saseumbeolle', svg({
    ground: ground(62),
    body: P('M70 132 L 40 120 M66 160 L 34 166 M72 188 L 46 206 M170 132 L 200 120 M174 160 L 206 166 M168 188 L 194 206', 'none', sw(7)) +
      P('M96 84 C 74 66 70 40 82 22 C 84 40 96 50 110 52 L 104 62 C 96 60 92 56 90 52 C 92 66 100 74 108 80 Z', '#9C6644', sw(6)) +
      P('M144 84 C 166 66 170 40 158 22 C 156 40 144 50 130 52 L 136 62 C 144 60 148 56 150 52 C 148 66 140 74 132 80 Z', '#9C6644', sw(6)) +
      E(120, 96, 38, 26, '#B07A54') + shellS,
    clip: sil(shellS),
    shade: shadow(180, 200, 70, 0.16) + E(98, 124, 10, 22, '#fff', `${rot(20, 98, 124)} opacity=".4"`),
    hi: '',
    detail: P('M120 104 V 208', 'none', sw(5)) + face(120, 92, { gap: 16, s: 0.85, mouthY: 14 }),
  }));
}

// 메뚜기: 옆모습
{
  const bodyS = P('M40 128 C 40 108 58 98 80 100 L 190 118 C 206 122 206 146 190 150 L 80 158 C 56 160 40 148 40 128 Z', '#8CE99A');
  save('mettugi', svg({
    ground: ground(84),
    body: P('M70 156 L 60 196 L 48 202 M96 156 L 100 196 L 112 202', 'none', sw(6)) +
      P('M60 104 C 70 70 92 50 120 40 M70 102 C 86 72 106 58 132 54', 'none', sw(4)) + bodyS +
      P('M110 128 C 140 70 176 72 196 110 L 214 196 L 200 200 L 184 128 C 170 108 150 110 132 140 Z', '#69DB7C', sw(6)),
    clip: sil(bodyS),
    shade: shadow(120, 200, 64, 0.14),
    hi: hl(64, 112, 5, 10, 60, 0.6),
    detail: eye1(64, 122, 0.95) + E(58, 142, 7, 4.5, '#FF9FB8', `${NS} opacity=".6"`) + smile(50, 142, 5, 3.5),
  }));
}

// 지렁이
save('jireongi', svg({
  ground: ground(86, 222, '#A86B43', 0.18),
  body: tube('M30 196 C 50 160 80 160 96 186 C 112 212 150 210 160 176 C 168 150 170 120 166 104', 30, '#FFA8A8') + C(166, 96, 24, '#FFA8A8'),
  hi: hl(156, 84, 5, 9, 40, 0.6),
  detail: eyes(156, 178, 94, 0.75) + cheeks(146, 188, 106, 0.6) + smile(167, 108, 6, 3.5) +
    `<g stroke-width="4" opacity=".4">${P('M150 150 h30 M146 166 h28 M60 176 l 10 -14 M44 184 l 12 -10')}</g>`,
}));

// 귀뚜라미: 긴 더듬이
{
  const bodyS = P('M40 134 C 40 112 58 102 80 104 L 180 112 C 204 116 206 150 184 156 L 80 162 C 56 164 40 154 40 134 Z', '#A0734C');
  save('gwitturami', svg({
    ground: ground(84),
    body: P('M72 160 L 60 198 L 48 204 M98 160 L 104 198 L 116 204', 'none', sw(6)) +
      P('M54 112 C 40 70 60 34 104 20 M64 108 C 62 72 84 44 130 34', 'none', sw(4)) +
      P('M120 118 C 140 96 196 90 214 130 C 200 140 160 142 130 140 Z', '#C4925E', sw(6)) + bodyS +
      P('M150 140 C 170 120 196 128 200 150 L 214 200 L 200 204 L 182 156 Z', '#A0734C', sw(6)),
    clip: sil(bodyS),
    shade: shadow(120, 210, 70, 0.14),
    hi: hl(62, 118, 5, 10, 60, 0.6),
    detail: eye1(66, 128, 0.95) + E(58, 148, 7, 4.5, '#FF9FB8', `${NS} opacity=".6"`) + smile(50, 146, 5, 3.5) +
      `<g stroke-width="3" opacity=".45">${P('M150 112 q 20 8 40 20')}</g>`,
  }));
}

// 사마귀: 세모 머리 + 든 앞다리
{
  const headS = P('M80 56 C 100 48 140 48 160 56 C 150 84 134 98 120 100 C 106 98 90 84 80 56 Z', '#8CE99A');
  save('samagwi', svg({
    ground: ground(56),
    body: E(120, 176, 30, 44, '#8CE99A') + P('M96 170 L 64 214 M144 170 L 176 214', 'none', sw(6)) + tube('M120 100 V 140', 14, '#8CE99A') +
      tube('M104 120 L 76 140 L 80 94', 9, '#69DB7C') + tube('M136 120 L 164 140 L 160 94', 9, '#69DB7C') +
      P('M76 50 L 60 22 M164 50 L 180 22', 'none', sw(4)) + headS + C(84, 58, 12, '#A9E34B', sw(5)) + C(156, 58, 12, '#A9E34B', sw(5)),
    clip: sil(headS),
    shade: '',
    hi: '',
    detail: eye1(84, 58, 0.8) + eye1(156, 58, 0.8) + smile(120, 78, 7, 3.5) + cheeks(100, 140, 74, 0.6),
  }));
}

// 모기: 뾰족한 침
{
  const bodyS = E(132, 120, 30, 34, '#ADB5BD');
  save('mogi', svg({
    ground: ground(54),
    body: E(170, 86, 40, 16, wingCol, `${sw(5)} ${rot(-30, 170, 86)}`) + E(176, 116, 36, 14, wingCol, `${sw(5)} ${rot(-6, 176, 116)}`) +
      P('M120 150 L 96 196 L 88 210 M136 152 L 132 200 L 138 214 M150 146 L 166 190 L 178 200', 'none', sw(5)) +
      E(170, 160, 30, 18, '#CED4DA', rot(30, 170, 160)) + bodyS + P('M104 122 L 40 140', 'none', sw(5)),
    clip: sil(bodyS),
    shade: shadow(170, 150, 40, 0.12),
    hi: hl(118, 102, 5, 9, 30, 0.6),
    detail: eyes(122, 144, 114, 0.75) + cheeks(114, 152, 128, 0.6) + `<g stroke-width="3" opacity=".45">${P('M156 152 q 8 6 6 16 M172 146 q 8 8 4 20')}</g>`,
  }));
}

report();
