// 바다 생물
import { svg, save, report, E, C, P, tube, rot, sw, NS, K, ground, shadow, hl, eyes, cheeks, smile, face, sil, omouth } from './lib.mjs';

const sea = (rx = 64) => ground(rx, 226, '#4DABF7', 0.2);
const eye1 = (x, y, s = 1) => E(x, y, 7.5 * s, 9.5 * s, K, NS) + C(x + 2.5 * s, y - 4 * s, 3 * s, '#fff', NS);
const bubbles = (pts) => pts.map(([x, y, r]) => C(x, y, r, '#E7F5FF', sw(4))).join('');

// 물고기
{
  const bodyS = E(108, 124, 70, 48, '#74C0FC');
  save('mulgogi', svg({
    ground: sea(70),
    body: P('M168 124 L 216 88 C 222 108 222 140 216 160 Z', '#4DABF7') + P('M86 80 C 100 54 136 56 146 82 Z', '#4DABF7', sw(6)) +
      bodyS + P('M120 152 C 118 170 128 180 142 178 C 138 166 138 158 140 150 Z', '#4DABF7', sw(5)) + bubbles([[30, 70, 8], [42, 46, 5]]),
    clip: sil(bodyS),
    shade: shadow(160, 190, 80, 0.12),
    hi: hl(70, 96, 7, 14, 50, 0.65),
    detail: eye1(74, 112) + E(68, 132, 8, 5, '#FF9FB8', `${NS} opacity=".55"`) + P('M44 132 Q 52 140 60 134', 'none', sw(4)) +
      `<g stroke-width="3.5" opacity=".45">${P('M120 104 q 10 10 0 20 M140 104 q 10 10 0 20 M130 124 q 10 10 0 20')}</g>`,
  }));
}

// 상어
{
  const bodyS = P('M24 128 C 34 98 80 88 120 90 C 158 92 186 106 200 120 C 186 140 150 156 110 156 C 70 156 34 148 24 128 Z', '#8FA9C9');
  save('sangeo', svg({
    ground: sea(80),
    body: P('M190 122 L 226 86 C 224 112 222 132 228 160 Z', '#8FA9C9') + P('M100 92 C 110 62 130 50 144 48 C 138 66 138 82 142 94 Z', '#8FA9C9') +
      P('M110 146 C 104 168 90 180 78 184 C 84 168 86 156 86 148 Z', '#8FA9C9', sw(6)) + bodyS +
      P('M30 134 C 60 154 120 160 170 140 C 150 152 110 158 74 154 C 50 150 36 144 30 134 Z', '#FFFFFF', NS),
    clip: sil(bodyS),
    shade: shadow(160, 200, 90, 0.12),
    hi: hl(80, 100, 5, 16, 80, 0.55),
    detail: eye1(70, 112) + P('M34 132 Q 60 146 86 132', 'none', sw(4)) + P('M42 136 l 5 6 l 5 -5 l 5 6 l 5 -5 l 5 6 l 5 -5', '#fff', sw(2.5)) +
      `<g stroke-width="3.5" opacity=".45">${P('M108 110 q -4 10 0 18 M118 110 q -4 10 0 18 M128 110 q -4 10 0 18')}</g>`,
  }));
}

// 문어
{
  const headS = E(120, 90, 60, 58, '#FF8787');
  const legs = ['M76 130 C 52 150 50 182 72 196 C 86 204 92 190 82 186', 'M98 140 C 90 168 96 196 114 206', 'M142 140 C 150 168 144 196 126 206', 'M164 130 C 188 150 190 182 168 196 C 154 204 148 190 158 186']
    .map(d => tube(d, 16, '#FF8787')).join('');
  save('muneo', svg({
    ground: sea(72),
    body: legs + headS,
    clip: sil(headS),
    shade: shadow(180, 140, 70, 0.12),
    hi: hl(86, 62, 9, 18, 35, 0.6),
    detail: face(120, 100, { gap: 22, mouth: 'o' }) + `<g fill="#FFD8D8" stroke="none">${C(72, 172, 4, '#FFD8D8')}${C(96, 170, 4, '#FFD8D8')}${C(144, 170, 4, '#FFD8D8')}${C(168, 172, 4, '#FFD8D8')}${C(104, 192, 4, '#FFD8D8')}${C(136, 192, 4, '#FFD8D8')}</g>` +
      bubbles([[196, 50, 8], [212, 28, 5]]),
  }));
}

// 오징어: 세모 지느러미 + 다리 열 개
{
  const bodyS = P('M120 22 C 150 50 158 90 156 140 L 84 140 C 82 90 90 50 120 22 Z', '#FFC9B9');
  const legs = [-36, -24, -12, 0, 12, 24, 36].map((dx, i) => tube(`M${120 + dx * 0.8} 138 C ${120 + dx} 168 ${120 + dx * 1.3} 190 ${120 + dx * 1.2 + (i % 2 ? 4 : -4)} 210`, 9, '#FFC9B9')).join('');
  save('ojingeo', svg({
    ground: sea(62),
    body: P('M120 22 L 64 70 L 92 84 Z', '#FFB0A0') + P('M120 22 L 176 70 L 148 84 Z', '#FFB0A0') + legs + bodyS,
    clip: sil(bodyS),
    shade: shadow(176, 120, 50, 0.12),
    hi: hl(106, 66, 5, 14, 20, 0.6),
    detail: face(120, 108, { gap: 16, s: 0.9 }) + `<g fill="#FF8787" stroke="none" opacity=".5">${C(110, 70, 4, '#FF8787')}${C(130, 82, 3.5, '#FF8787')}${C(116, 92, 3, '#FF8787')}</g>`,
  }));
}

// 돌고래: 점프
{
  const bodyS = P('M28 132 C 34 110 60 94 92 90 C 132 86 172 100 198 132 C 206 142 212 148 218 150 C 210 158 196 160 186 154 C 160 138 120 130 90 136 C 70 140 52 144 40 144 C 30 144 26 138 28 132 Z', '#91A7FF');
  save('dolgorae', svg({
    ground: sea(80),
    body: P('M198 148 L 224 122 L 216 150 L 226 176 Z', '#91A7FF') + P('M118 90 C 126 68 142 60 150 62 C 144 76 144 88 148 96 Z', '#91A7FF') + bodyS +
      P('M40 140 C 70 132 100 124 130 128 C 110 132 84 140 60 144 Z', '#DBE4FF', NS) +
      P('M112 132 C 110 152 98 162 86 164 C 92 152 94 142 96 136 Z', '#91A7FF', sw(6)),
    clip: sil(bodyS),
    shade: shadow(150, 180, 70, 0.12),
    hi: hl(90, 100, 5, 18, 80, 0.6),
    detail: eye1(66, 112) + P('M32 134 Q 44 140 56 136', 'none', sw(4)) + E(76, 128, 8, 4.5, '#FF9FB8', `${NS} opacity=".55"`) +
      `<g stroke="#4DABF7" stroke-width="5" opacity=".6">${P('M30 196 q 15 -12 30 0 q 15 12 30 0 M140 204 q 15 -12 30 0 q 15 12 30 0')}</g>`,
  }));
}

// 새우
save('saeu', svg({
  ground: sea(66),
  body: P('M118 186 L 96 214 L 130 206 L 146 220 L 148 192 Z', '#FFA94D', sw(6)) +
    tube('M156 98 C 80 84 54 154 120 188', 32, '#FFA94D') + E(164, 94, 36, 30, '#FFA94D') +
    P('M190 82 C 206 56 214 40 228 30 M182 76 C 192 52 196 36 204 22', 'none', `stroke="${K}" ${sw(4)}`),
  hi: hl(150, 76, 6, 12, 60, 0.6),
  detail: eye1(170, 88, 0.9) + E(184, 104, 7, 4.5, '#FF9FB8', `${NS} opacity=".6"`) + smile(168, 106, 6, 3.5) +
    `<g stroke-width="4" opacity=".5">${P('M118 92 q 4 14 -2 30 M96 108 q 10 10 8 26 M86 136 q 14 4 18 18 M96 160 q 14 -4 24 6')}</g>` +
    `<g stroke-width="4">${P('M138 118 l -6 12 M126 130 l -8 10 M118 146 l -10 6')}</g>`,
}));

// 게: 집게발 + 눈자루
{
  const bodyS = E(120, 142, 66, 44, '#FF6B6B');
  save('ge', svg({
    ground: sea(80),
    body: P('M58 150 L 30 170 L 26 190 M60 164 L 40 186 L 40 204 M182 150 L 210 170 L 214 190 M180 164 L 200 186 L 200 204', 'none', sw(9)) +
      tube('M70 120 C 50 110 44 94 46 80', 10, '#FF6B6B') + tube('M170 120 C 190 110 196 94 194 80', 10, '#FF6B6B') +
      P('M46 84 C 24 74 22 44 42 36 C 46 50 54 54 62 52 C 66 66 60 82 46 84 Z', '#FF6B6B') + P('M194 84 C 216 74 218 44 198 36 C 194 50 186 54 178 52 C 174 66 180 82 194 84 Z', '#FF6B6B') +
      tube('M100 104 V 82 M140 104 V 82', 6, '#FF6B6B') + C(100, 76, 14, '#FFFFFF') + C(140, 76, 14, '#FFFFFF') + bodyS,
    clip: sil(bodyS),
    shade: shadow(180, 190, 70, 0.12),
    hi: hl(86, 124, 7, 14, 60, 0.6),
    detail: E(102, 78, 6, 8, K, NS) + E(142, 78, 6, 8, K, NS) + C(104, 75, 2.4, '#fff', NS) + C(144, 75, 2.4, '#fff', NS) +
      cheeks(88, 152, 146) + smile(120, 146, 12, 4.5),
  }));
}

// 조개: 부채꼴 껍데기
{
  const shellS = P('M36 168 C 36 102 76 62 120 62 C 164 62 204 102 204 168 Q 120 196 36 168 Z', '#FFC9C9');
  save('jogae', svg({
    ground: ground(76),
    body: shellS,
    clip: sil(shellS),
    shade: shadow(196, 190, 80, 0.12),
    hi: hl(76, 104, 7, 16, 35, 0.6),
    detail: `<g stroke-width="4" opacity=".45">${P('M120 66 V 110 M84 76 L 100 112 M156 76 L 140 112 M56 104 L 82 124 M184 104 L 158 124')}</g>` + face(120, 140, { gap: 20 }),
  }));
}

// 불가사리
{
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 40 : 96;
    const x = 120 + r * Math.cos(a), y = 128 + r * Math.sin(a);
    if (k === 0) d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
    else d += ` Q ${(120 + (k % 2 ? 54 : 70) * Math.cos(a - Math.PI / 10)).toFixed(1)} ${(128 + (k % 2 ? 54 : 70) * Math.sin(a - Math.PI / 10)).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  d += ` Q ${(120 + 70 * Math.cos(-Math.PI / 2 - Math.PI / 10)).toFixed(1)} ${(128 + 70 * Math.sin(-Math.PI / 2 - Math.PI / 10)).toFixed(1)} 120 32 Z`;
  const s = P(d, '#FFA94D');
  save('bulgasari', svg({
    ground: sea(70),
    body: s,
    clip: sil(s),
    shade: shadow(196, 190, 90, 0.12),
    hi: hl(110, 64, 5, 12, 10, 0.6),
    detail: face(120, 124, { gap: 16, s: 0.9 }) + `<g fill="#FFE8CC" stroke="none">${C(120, 66, 4, '#FFE8CC')}${C(60, 112, 4, '#FFE8CC')}${C(180, 112, 4, '#FFE8CC')}${C(84, 188, 4, '#FFE8CC')}${C(156, 188, 4, '#FFE8CC')}</g>`,
  }));
}

// 금붕어: 하늘하늘 꼬리
{
  const bodyS = E(104, 118, 56, 48, '#FF922B');
  save('geumbungeo', svg({
    ground: sea(64),
    body: P('M148 110 C 182 70 222 76 214 112 C 206 128 190 126 176 122 C 196 136 210 164 186 180 C 168 188 158 160 148 132 Z', '#FFC078') +
      P('M90 72 C 100 52 126 52 132 74 Z', '#FFC078', sw(6)) + bodyS + bubbles([[34, 64, 8], [52, 40, 5], [30, 30, 4]]),
    clip: sil(bodyS),
    shade: shadow(150, 170, 64, 0.12),
    hi: hl(76, 92, 7, 14, 50, 0.65),
    detail: eye1(80, 110, 1.1) + E(74, 132, 8, 5, '#FF6B6B', `${NS} opacity=".5"`) + omouth(54, 126, 5) +
      `<g stroke-width="3.5" opacity=".45">${P('M180 96 q 14 6 22 18 M176 146 q 10 10 12 24')}</g>`,
  }));
}

// 해마
save('haema', svg({
  ground: sea(50),
  body: tube('M130 150 C 116 182 120 208 144 208 C 162 208 164 186 150 182', 16, '#FFD43B') +
    P('M150 100 C 170 106 176 124 166 136 L 156 128 Z', '#FFA94D', sw(5)) +
    E(130, 118, 32, 44, '#FFD43B', rot(-12, 130, 118)) + tube('M104 66 L 74 72', 12, '#FFD43B') + E(124, 62, 30, 26, '#FFD43B') +
    P('M118 38 L 122 24 L 130 36 L 138 26 L 140 42 Z', '#FFA94D', sw(5)),
  hi: hl(112, 50, 5, 10, 40, 0.6),
  detail: eye1(126, 58) + E(140, 72, 7, 4.5, '#FF9FB8', `${NS} opacity=".6"`) +
    `<g stroke-width="4" opacity=".45">${P('M110 110 q 10 4 20 0 M110 126 q 10 4 20 0 M114 142 q 10 4 18 0')}</g>`,
}));

// 물개
{
  const headS = E(120, 90, 50, 44, '#A5B4C8'), bodyS = P('M76 116 C 58 168 70 210 120 212 C 170 210 182 168 164 116 Z', '#A5B4C8');
  save('mulgae', svg({
    ground: sea(70),
    body: P('M90 204 C 70 214 54 214 46 206 C 60 198 74 194 92 194 Z', '#8C9DB5') + P('M150 204 C 170 214 186 214 194 206 C 180 198 166 194 148 194 Z', '#8C9DB5') +
      bodyS + P('M78 140 C 60 160 52 176 56 184 C 70 180 84 166 90 152 Z', '#8C9DB5', sw(6)) + P('M162 140 C 180 160 188 176 184 184 C 170 180 156 166 150 152 Z', '#8C9DB5', sw(6)) +
      E(120, 170, 26, 32, '#D0D8E4', NS) + headS + E(120, 106, 22, 15, '#D0D8E4', sw(5)),
    clip: sil(headS + bodyS),
    shade: shadow(186, 160, 76, 0.11),
    hi: hl(92, 66, 8, 14, 35, 0.6),
    detail: eyes(100, 140, 84) + cheeks(84, 156, 102) + E(120, 100, 7, 5, K, NS) + P('M120 105 V 109 M120 109 Q 114 116 108 112 M120 109 Q 126 116 132 112', 'none', sw(3)) +
      `<g stroke-width="2.5" opacity=".5">${P('M100 106 L 78 102 M100 112 L 78 116 M140 106 L 162 102 M140 112 L 162 116')}</g>`,
  }));
}

// 꽃게: 넓적하고 양옆이 뾰족한 등
{
  const bodyS = P('M22 128 L 56 112 C 80 96 160 96 184 112 L 218 128 L 186 140 C 170 168 70 168 54 140 Z', '#748FFC');
  save('kkotge', svg({
    ground: sea(84),
    body: P('M64 150 L 40 176 L 34 196 M80 158 L 66 186 L 66 206 M176 150 L 200 176 L 206 196 M160 158 L 174 186 L 174 206', 'none', sw(9)) +
      tube('M72 108 C 56 96 52 80 54 68', 9, '#748FFC') + tube('M168 108 C 184 96 188 80 186 68', 9, '#748FFC') +
      P('M54 72 C 34 64 32 36 50 28 C 54 42 62 46 70 44 C 74 58 68 72 54 72 Z', '#FF8787') + P('M186 72 C 206 64 208 36 190 28 C 186 42 178 46 170 44 C 166 58 172 72 186 72 Z', '#FF8787') +
      tube('M104 102 V 86 M136 102 V 86', 5, '#748FFC') + C(104, 80, 11, '#FFFFFF') + C(136, 80, 11, '#FFFFFF') + bodyS,
    clip: sil(bodyS),
    shade: shadow(180, 200, 80, 0.12),
    hi: hl(80, 116, 5, 14, 70, 0.6),
    detail: E(105, 82, 5, 6.5, K, NS) + E(137, 82, 5, 6.5, K, NS) + C(107, 79, 2, '#fff', NS) + C(139, 79, 2, '#fff', NS) +
      cheeks(92, 148, 138, 0.9) + smile(120, 136, 10, 4) + `<g fill="#DBE4FF" stroke="none">${C(70, 124, 4, '#DBE4FF')}${C(170, 124, 4, '#DBE4FF')}${C(120, 112, 4, '#DBE4FF')}</g>`,
  }));
}

// 복어: 동글 + 가시
{
  let spikes = '';
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, x = 120 + 70 * Math.cos(a), y = 124 + 66 * Math.sin(a);
    spikes += `M${x.toFixed(1)} ${y.toFixed(1)} L ${(120 + 84 * Math.cos(a)).toFixed(1)} ${(124 + 80 * Math.sin(a)).toFixed(1)} `;
  }
  const bodyS = E(120, 124, 70, 66, '#FFE066');
  save('bogeo', svg({
    ground: sea(60),
    body: P(spikes, 'none', sw(6)) + P('M186 110 L 214 92 L 210 124 L 214 156 L 186 138 Z', '#FFC94D') + bodyS + E(120, 150, 48, 34, '#FFF9DB', NS),
    clip: sil(bodyS),
    shade: shadow(186, 180, 80, 0.12),
    hi: hl(84, 86, 8, 16, 40, 0.65),
    detail: eyes(98, 140, 108, 1.05) + cheeks(80, 160, 128) + omouth(120, 140, 6),
  }));
}

// 가오리: 넓은 날개 + 긴 꼬리
{
  const bodyS = P('M120 58 C 150 58 188 96 222 118 C 190 132 158 150 120 166 C 82 150 50 132 18 118 C 52 96 90 58 120 58 Z', '#91A7FF');
  save('gaori', svg({
    ground: sea(70),
    body: tube('M120 160 C 124 186 116 204 132 226', 4, '#91A7FF') + bodyS + P('M60 118 C 90 112 150 112 180 118 C 150 134 90 134 60 118 Z', '#DBE4FF', NS),
    clip: sil(bodyS),
    shade: shadow(190, 170, 70, 0.12),
    hi: hl(96, 86, 5, 14, 60, 0.6),
    detail: eyes(104, 136, 98, 0.9) + cheeks(92, 148, 114, 0.8) + smile(120, 116, 10, 4),
  }));
}

report();
