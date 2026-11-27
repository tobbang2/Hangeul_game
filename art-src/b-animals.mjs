// 동물 2: 새·파충류·양서류·특수 모양
import { bird, svg, save, report, E, C, P, R, tube, pair, scallop, sw, NS, K, PAL, ground, shadow, hl, eyes, cheeks, smile, face, sil } from './lib.mjs';

// 병아리
save('byeongari', bird({
  col: '#FFE066', belly: '#FFF3BF', bodyE: [120, 148, 58, 62], eyeY: 126, gap: 20,
  front: P('M112 88 C 106 72 116 64 121 74 C 124 62 136 66 128 86 Z', '#FFE066', sw(5)),
  beak: P('M108 142 Q 120 136 132 142 L 120 156 Z', PAL.orange, sw(5)),
}));

// 오리: 넓적한 부리
save('ori', bird({
  col: '#FFFFFF', belly: '#FFFFFF', eyeY: 104,
  front: P('M114 70 C 112 58 122 56 124 66 C 130 58 138 64 130 72 Z', '#FFFFFF', sw(5)),
  beak: P('M96 128 Q 120 116 144 128 Q 146 144 120 146 Q 94 144 96 128 Z', PAL.orange, sw(5)),
  det: P('M104 132 Q 120 138 136 132', 'none', sw(3)),
}));

// 닭: 빨간 볏·턱볏 + 꼬리깃
save('dak', bird({
  col: '#FFFFFF', belly: '#FFFFFF', eyeY: 104, beakCol: '#FFC94D',
  back: P('M176 116 C 204 86 222 116 204 138 C 222 140 216 168 192 164 Z', '#FFFFFF'),
  front: P('M98 76 C 92 58 106 52 112 64 C 112 48 130 48 130 62 C 138 50 152 58 144 76 Z', PAL.red, sw(6)) +
    E(120, 150, 6, 8, PAL.red, sw(4)),
}));

// 부엉이: 큰 눈 테두리 + 귀깃
save('bueongi', bird({
  col: '#A86B43', belly: '#E9C08F', wing: '#8B5A3C', eyeY: 106,
  back: pair('M78 92 L 70 58 L 102 78 Z', '#A86B43'),
  front: C(98, 106, 22, '#FFF1DC', sw(5)) + C(142, 106, 22, '#FFF1DC', sw(5)),
  det: `<g stroke-width="4" opacity=".5">${P('M106 166 l 6 6 l 6 -6 M124 166 l 6 6 l 6 -6 M114 182 l 6 6 l 6 -6')}</g>`,
}));

// 비둘기: 회보라 + 목 무지갯빛 띠
save('bidulgi', bird({
  col: '#C3C0D8', belly: '#E4E2EF', wing: '#A9A5C2', beakCol: '#8F88A8', feetCol: '#FF9FB8', eyeY: 104,
  front: P('M66 142 C 90 156 150 156 174 142 C 172 154 168 162 160 168 C 136 176 104 176 80 168 C 72 162 68 154 66 142 Z', '#7FD1B9', sw(5)),
}));

// 앵무새: 초록 몸 + 빨간 머리깃 + 파란 날개 + 굽은 부리
save('aengmusae', bird({
  col: '#69DB7C', belly: '#B2F2BB', wing: '#5C9BF5', eyeY: 104,
  front: P('M86 84 C 90 58 150 58 154 84 C 140 74 100 74 86 84 Z', PAL.red, sw(5)),
  beak: P('M106 118 C 108 104 134 104 136 118 C 136 134 126 142 116 146 C 122 136 120 126 106 118 Z', '#FFE8A8', sw(5)),
}));

// 딱따구리: 빨간 모자 + 검은 날개 + 뾰족 부리
save('ttakttaguri', bird({
  col: '#FFFFFF', belly: '#FFFFFF', wing: PAL.black, beakCol: '#FFC94D', eyeY: 108,
  front: P('M80 86 C 84 56 156 56 160 86 C 140 76 100 76 80 86 Z', PAL.red, sw(5)) ,
  beak: P('M110 124 L 120 160 L 130 124 Z', '#FFC94D', sw(5)),
  det: `<g stroke-width="4" opacity=".55">${P('M60 168 l 10 4 M180 168 l -10 4')}</g>`,
}));

// 펭귄: 남색 + 흰 얼굴·배
save('penggwin', bird({
  col: '#5B6B8C', belly: '#FFFFFF', wing: '#4A5878', eyeY: 108,
  front: P('M120 92 C 104 70 72 82 80 112 C 86 132 104 138 120 138 C 136 138 154 132 160 112 C 168 82 136 70 120 92 Z', '#FFFFFF', NS),
}));

// 타조: 긴 목·다리
{
  const bodyS = scallop(118, 136, 54, 12, 9, '#6B5B73', '', 38);
  save('tajo', svg({
    ground: ground(54, 224),
    body: tube('M104 160 L 98 214 M134 160 L 140 214', 7, '#FFB3A0') + E(92, 216, 14, 7, '#FFB3A0', sw(5)) + E(146, 216, 14, 7, '#FFB3A0', sw(5)) +
      scallop(170, 118, 18, 7, 6, '#FFFFFF') + bodyS +
      tube('M130 112 C 134 90 112 76 116 56', 11, '#FFB3A0') + E(116, 48, 22, 19, '#FFB3A0') + P('M134 46 L 156 52 L 134 60 Z', '#FFD8A8', sw(5)) +
      P('M104 32 C 100 22 110 20 112 28 C 114 18 124 22 118 32 Z', '#6B5B73', sw(4)),
    clip: sil(bodyS),
    shade: shadow(170, 170, 70, 0.14),
    hi: hl(104, 40, 5, 8, 35, 0.6),
    detail: E(114, 44, 5.5, 7, K, NS) + C(116, 41, 2.2, '#fff', NS) + E(104, 56, 6, 3.5, '#FF8FA3', `${NS} opacity=".6"`),
  }));
}

// 양: 몽글몽글 털
{
  const faceS = E(120, 112, 30, 36, '#EBD5C1');
  save('yang', svg({
    ground: ground(62),
    body: E(92, 214, 11, 8, '#6B5B73', sw(5)) + E(148, 214, 11, 8, '#6B5B73', sw(5)) +
      scallop(120, 172, 60, 14, 9, '#FFFFFF', '', 42) + scallop(120, 100, 46, 12, 8, '#FFFFFF', '', 42) +
      pair('M92 100 C 70 92 60 104 66 112 C 72 120 86 116 94 108 Z', '#EBD5C1') + faceS + scallop(120, 80, 24, 8, 6, '#FFFFFF', sw(6), 14),
    clip: sil(faceS),
    shade: shadow(150, 150, 40, 0.1),
    hi: hl(90, 150, 10, 16, 35, 0.5),
    detail: eyes(108, 132, 108, 0.85) + cheeks(98, 142, 124, 0.8) + P('M114 128 Q 120 124 126 128 Q 120 134 114 128 Z', K, sw(3)) + smile(120, 136, 6, 3.5),
  }));
}

// 고슴도치: 가시
{
  let d = '';
  for (let k = 0; k <= 22; k++) {
    const a = Math.PI * (1.02 + (k / 22) * 0.96), r = k % 2 ? 98 : 74;
    d += `${k ? 'L' : 'M'}${(120 + r * Math.cos(a)).toFixed(1)} ${(142 + r * 0.9 * Math.sin(a)).toFixed(1)} `;
  }
  const headS = E(120, 136, 62, 54, '#F5DDBF');
  save('goseumdochi', svg({
    ground: ground(66),
    body: P(d + 'L 196 180 L 44 180 Z', '#8B5A3C') + E(120, 190, 50, 30, '#F5DDBF') + E(94, 214, 16, 9, '#F5DDBF') + E(146, 214, 16, 9, '#F5DDBF') + headS +
      C(72, 98, 11, '#F5DDBF', sw(5)) + C(168, 98, 11, '#F5DDBF', sw(5)),
    clip: sil(headS),
    shade: shadow(188, 176, 72, 0.1),
    hi: hl(86, 112, 8, 14, 35, 0.6),
    detail: face(120, 130, { gap: 22, mouth: 'none' }) + C(120, 152, 7, K, NS) + smile(120, 162, 8, 3.5),
  }));
}

// 낙타: 옆모습, 혹 두 개
{
  const bodyS = P('M50 152 C 46 120 70 110 88 118 C 96 84 122 84 130 112 C 138 86 166 86 172 118 C 186 122 194 140 188 158 C 170 170 70 170 50 152 Z', '#E3B677');
  save('nakta', svg({
    ground: ground(80),
    body: tube('M72 160 V 212 M98 164 V 214 M148 164 V 214 M172 160 V 212', 9, '#E3B677') +
      tube('M188 140 C 200 146 204 160 200 172', 4, '#A86B43') +
      bodyS + P('M60 146 C 40 128 34 100 40 82 L 62 86 C 60 102 64 120 76 132 Z', '#E3B677') + E(40, 74, 24, 17, '#E3B677') +
      P('M46 58 C 50 50 58 52 56 62 Z', '#E3B677', sw(5)),
    clip: sil(bodyS),
    shade: shadow(160, 190, 70, 0.13),
    hi: hl(110, 100, 6, 12, 30, 0.6),
    detail: E(42, 70, 5, 6.5, K, NS) + C(43.5, 67.5, 2, '#fff', NS) + C(22, 76, 2.5, K, NS) + P('M22 84 Q 30 88 36 84', 'none', sw(3)) +
      E(50, 82, 6, 3.5, '#FF8FA3', `${NS} opacity=".6"`),
  }));
}

// 공룡: 귀여운 초록 공룡
{
  const headS = E(120, 92, 52, 44, '#8CE99A'), bodyS = E(120, 166, 52, 52, '#8CE99A');
  save('gongnyong', svg({
    ground: ground(70),
    body: P('M160 184 C 196 194 222 182 230 160 C 208 168 188 166 168 158 Z', '#8CE99A') +
      pair('M96 54 L 102 30 L 116 50 Z', '#FFA94D', sw(6)) + P('M114 50 L 120 22 L 126 50 Z', '#FFA94D', sw(6)) +
      E(94, 214, 18, 10, '#8CE99A') + E(146, 214, 18, 10, '#8CE99A') + bodyS + E(120, 176, 32, 36, '#D3F9D8', NS) +
      tube('M80 150 Q 70 162 76 170 M160 150 Q 170 162 164 170', 8, '#8CE99A') + headS,
    clip: sil(headS + bodyS),
    shade: shadow(186, 168, 80, 0.11),
    hi: hl(88, 66, 8, 14, 35, 0.6),
    detail: eyes(100, 140, 86) + cheeks(84, 156, 104) + P('M100 108 Q 120 126 140 108 Z', '#8C3A4E', sw(4)) + P('M108 110 L 111 115 L 114 111 M126 111 L 129 115 L 132 110', '#fff', sw(2)) +
      `<g stroke-width="3" opacity=".4">${P('M104 168 h32 M106 182 h28 M110 196 h20')}</g>`,
  }));
}

// 개구리: 눈이 머리 위에
{
  const headS = E(120, 124, 70, 44, '#8CE99A'), bodyS = E(120, 176, 56, 40, '#8CE99A');
  save('gaeguri', svg({
    ground: ground(74),
    body: E(80, 214, 28, 10, '#8CE99A') + E(160, 214, 28, 10, '#8CE99A') + bodyS + E(120, 184, 34, 26, '#D3F9D8', NS) +
      E(84, 196, 14, 18, '#8CE99A', sw(6)) + E(156, 196, 14, 18, '#8CE99A', sw(6)) + headS + C(86, 88, 22, '#8CE99A') + C(154, 88, 22, '#8CE99A'),
    clip: sil(headS + bodyS),
    shade: shadow(186, 176, 80, 0.11),
    hi: hl(70, 104, 8, 14, 50, 0.6),
    detail: eyes(86, 154, 88, 1.05) + cheeks(68, 172, 128) + P('M84 128 Q 120 162 156 128', 'none', sw(5)) + C(110, 112, 2.5, K, NS) + C(130, 112, 2.5, K, NS),
  }));
}

// 거북이: 육각 무늬 등딱지
{
  const shellS = P('M32 162 C 32 100 76 74 112 74 C 150 74 182 102 182 162 Z', '#69DB7C');
  save('geobugi', svg({
    ground: ground(88),
    body: E(58, 180, 18, 16, '#B2F2BB') + E(156, 180, 18, 16, '#B2F2BB') + E(18, 158, 14, 8, '#B2F2BB', sw(6)) +
      tube('M176 150 C 186 140 188 130 190 124', 16, '#B2F2BB') + E(194, 116, 28, 25, '#B2F2BB') +
      shellS + R(24, 156, 166, 20, 10, '#40C057'),
    clip: sil(shellS),
    shade: shadow(170, 170, 70, 0.14),
    hi: hl(66, 104, 7, 16, 40, 0.6),
    detail: `<g stroke-width="5">${P('M86 118 L 106 104 L 128 116 L 128 138 L 106 150 L 86 138 Z')}${P('M86 118 L 64 112 M128 116 L 150 108 M128 138 L 156 144 M86 138 L 58 146 M106 104 L 108 84 M106 150 V 158')}</g>` +
      E(200, 108, 6, 7.5, K, NS) + C(202, 105, 2.4, '#fff', NS) + P('M190 128 Q 200 134 210 128', 'none', sw(3.5)) + E(186, 120, 6, 4, '#FF9FB8', `${NS} opacity=".55"`),
  }));
}

// 악어: 옆모습, 이빨
{
  const bodyS = P('M20 150 C 20 132 34 124 54 124 L 112 116 C 150 108 186 116 210 136 C 218 142 224 150 230 150 C 214 162 188 172 150 172 L 56 172 C 36 172 20 166 20 150 Z', '#69DB7C');
  save('ageo', svg({
    ground: ground(96),
    body: E(78, 182, 14, 14, '#69DB7C') + E(160, 182, 14, 14, '#69DB7C') + bodyS + C(96, 116, 15, '#69DB7C') +
      P('M120 116 l 8 -10 l 8 10 M144 116 l 8 -10 l 8 10 M168 122 l 8 -10 l 8 12', '#40C057', sw(5)),
    clip: sil(bodyS),
    shade: shadow(150, 210, 70, 0.14),
    hi: hl(60, 134, 4, 14, 80, 0.55),
    detail: E(96, 112, 6, 7.5, K, NS) + C(98, 109, 2.4, '#fff', NS) + P('M24 150 L 98 150', 'none', sw(4)) +
      P('M34 150 l 5 7 l 5 -7 M52 150 l 5 7 l 5 -7 M70 150 l 5 7 l 5 -7', '#fff', sw(2.5)) + C(30, 138, 2.5, K, NS) +
      `<g opacity=".35" stroke-width="3">${P('M130 140 a 6 6 0 1 0 0.1 0 M160 144 a 6 6 0 1 0 0.1 0 M110 152 a 5 5 0 1 0 0.1 0')}</g>`,
  }));
}

// 뱀: 굽이굽이 + 갈래 혀
save('baem', svg({
  ground: ground(80),
  body: tube('M44 200 C 20 176 52 146 110 154 C 168 162 204 140 176 108', 30, '#A9E34B') + E(162, 92, 36, 28, '#A9E34B') ,
  shade: '',
  hi: hl(146, 78, 6, 11, 50, 0.6),
  detail: eyes(148, 176, 88, 0.85) + cheeks(136, 190, 102, 0.8) + smile(162, 104, 8, 3.5) + P('M140 104 L 124 108 M124 108 L 116 102 M124 108 L 116 114', 'none', `stroke="#FF6B6B" ${sw(3.5)}`) +
    `<g fill="#69DB7C" stroke="none">${C(60, 176, 6, '#69DB7C')}${C(96, 158, 6, '#69DB7C')}${C(134, 158, 6, '#69DB7C')}${C(176, 136, 6, '#69DB7C')}</g>`,
}));

report();
