// 5.1차 끝말잇기 낱말 3: 몸(노란 동그라미 표시, k-body와 같은 규칙) + 장난감·놀이
import { svg, save, report, E, C, P, R, tube, pair, scallop, rot, sw, NS, K, ground, shadow, hl, sil } from './lib.mjs';
import { dog } from './dog.mjs';
import { person, HAIR, SKIN } from './person.mjs';

const ring = (x, y, rx, ry = rx, a = 0) =>
  E(x, y, rx, ry, '#FFE066', `stroke="none" opacity=".35" ${a ? rot(a, x, y) : ''}`) +
  E(x, y, rx, ry, 'none', `stroke="#F59F00" ${sw(6)} stroke-dasharray="10 8" ${a ? rot(a, x, y) : ''}`);
const spark = (x, y) => P(`M${x} ${y - 10} Q ${x + 2} ${y - 2} ${x + 10} ${y} Q ${x + 2} ${y + 2} ${x} ${y + 10} Q ${x - 2} ${y + 2} ${x - 10} ${y} Q ${x - 2} ${y - 2} ${x} ${y - 10} Z`, '#FFD43B', sw(3.5));
/** 사람 그림 위에 표시를 덧그린다(person()의 detail 끝에 붙임) */
const mark = (svgText, extra) => svgText.replace(/<\/g>\n<\/svg>\n$/, `${extra}</g>\n</svg>\n`);

/* ---------------- 몸 ---------------- */
const BROWN = '#8B5A3C';

// 이빨: 활짝 웃어 보이는 하얀 이
save('ippal', mark(person({ hairFront: HAIR.fringe(BROWN), outfit: '#FFD43B', outfit2: '#5C9BF5',
  face: P('M100 108 Q 120 136 140 108 Z', '#8C3A4E', sw(4)) + P('M102 109 L 138 109 L 134 118 L 106 118 Z', '#FFFFFF', sw(2.5)) + P('M114 109 V 118 M126 109 V 118', 'none', sw(2)) }),
  ring(120, 114, 30, 18) + spark(196, 70) + spark(46, 64)));

// 손가락: 손을 펴서 하나·둘 세는 모습(위로 편 손가락에 표시)
{
  const hand = P('M82 214 L 80 150 C 70 140 56 122 60 112 C 66 102 80 112 90 124 L 92 72 C 92 60 108 60 108 72 L 110 116 L 112 56 C 112 44 128 44 128 56 L 130 116 L 134 64 C 134 52 150 52 150 64 L 150 122 L 156 88 C 158 78 172 80 170 92 L 166 150 C 164 184 150 206 140 214 Z', SKIN);
  save('songarak', svg({
    ground: ground(54, 224),
    body: R(76, 204, 72, 20, 6, '#74C0FC') + hand,
    clip: sil(hand), shade: shadow(196, 180, 60, 0.1), hi: '',
    detail: `<g stroke-width="3" opacity=".45">${P('M100 136 q 10 4 20 0 M120 136 q 10 4 20 0')}</g>` +
      `<g fill="#FFF0F0" stroke="${K}" stroke-width="3">${R(95, 64, 10, 9, 4, '')}${R(115, 48, 10, 9, 4, '')}${R(137, 56, 10, 9, 4, '')}${R(158, 82, 9, 8, 4, '', rot(10, 162, 86))}</g>` +
      ring(120, 74, 44, 32) + spark(196, 50),
  }));
}

// 손바닥: 쫙 편 손의 안쪽 + 손금
{
  const palm = P('M76 210 L 74 136 C 62 126 46 106 52 96 C 60 86 76 98 86 110 L 88 64 C 88 52 104 52 104 64 L 106 106 L 108 46 C 108 34 124 34 124 46 L 126 106 L 130 54 C 130 42 146 42 146 54 L 146 112 L 156 80 C 160 70 174 74 170 86 L 162 140 C 160 174 148 200 140 210 Z', SKIN);
  save('sonbadak', svg({
    ground: ground(54, 224),
    body: R(70, 200, 76, 22, 6, '#FF9FCB') + palm,
    clip: sil(palm), shade: '', hi: '',
    detail: `<g stroke="#D9967A" stroke-width="4">${P('M82 148 C 100 140 124 140 150 146 M86 170 C 104 158 124 156 146 166 M110 196 C 108 176 112 160 124 146')}</g>` +
      ring(114, 160, 40, 36) + spark(200, 120),
  }));
}

// 발가락: 맨발(위에서 본 모습) + 발가락 표시
{
  const foot = P('M84 214 C 64 200 60 160 66 124 C 72 90 96 74 126 76 C 156 78 176 98 174 130 C 172 160 158 196 146 212 C 132 224 100 226 84 214 Z', SKIN);
  const toes = C(76, 84, 16, SKIN) + C(102, 62, 13, SKIN) + C(128, 56, 12, SKIN) + C(152, 62, 11, SKIN) + C(172, 78, 10, SKIN);
  save('balgarak', svg({
    ground: ground(50, 224),
    body: foot + toes,
    clip: sil(foot), shade: shadow(196, 196, 70, 0.1), hi: '',
    detail: `<g fill="#FFF0F0" stroke="${K}" stroke-width="2.5">${E(76, 78, 6, 5, '')}${E(102, 56, 5, 4, '')}${E(128, 50, 5, 4, '')}${E(152, 56, 4.5, 3.5, '')}${E(172, 72, 4, 3, '')}</g>` +
      E(124, 68, 74, 34, 'none', `stroke="#F59F00" ${sw(6)} stroke-dasharray="10 8"`) + spark(206, 36),
  }));
}

// 어깨: 아이의 두 어깨 표시
save('eokkae', mark(person({ hairFront: HAIR.short(BROWN), outfit: '#8CE99A', outfit2: '#5C9BF5' }),
  ring(84, 146, 22, 16) + ring(156, 146, 22, 16) + spark(206, 108) + spark(34, 108)));

// 입술: 뽀뽀하듯 쪽 내민 입술
save('ipsul', mark(person({ hairBack: HAIR.longBack(BROWN), hairFront: HAIR.fringe(BROWN), outfit: '#FF9FCB', outfit2: '#FF9FCB',
  face: P('M106 112 C 110 104 116 106 120 109 C 124 106 130 104 134 112 C 130 124 110 124 106 112 Z', '#FF6B8B', sw(3.5)) + P('M108 113 Q 120 116 132 113', 'none', sw(2.5)) }),
  ring(120, 113, 26, 18) + P('M164 84 C 160 74 172 70 174 80 C 176 70 188 74 184 84 L 174 96 Z', '#FF8FAB', sw(3))));

// 눈썹: 놀라서 쑥 올라간 굵은 눈썹
save('nunsseop', mark(person({ hairFront: HAIR.short(BROWN), outfit: '#74C0FC', outfit2: '#4A5878', mouth: 'open',
  face: P('M90 76 Q 102 66 114 74 M126 74 Q 138 66 150 76', 'none', `stroke="${BROWN}" ${sw(8)}`) }),
  ring(102, 72, 20, 12) + ring(138, 72, 20, 12) + spark(200, 52)));

// 머리카락: 긴 머리카락 + 빗
save('meorikarak', mark(person({ hairBack: P('M66 80 C 52 130 54 180 70 204 L 170 204 C 186 180 188 130 174 80 Z', '#A0643A'), hairFront: HAIR.fringe('#A0643A'), outfit: '#B197FC', outfit2: '#9775FA',
  hold: R(160, 40, 56, 18, 6, '#FFD43B', `${sw(5)} ${rot(30, 188, 49)}`) + `<g ${rot(30, 188, 49)} stroke="${K}" stroke-width="4">${P('M168 58 v 12 M178 58 v 12 M188 58 v 12 M198 58 v 12 M208 58 v 12')}</g>` }),
  ring(120, 60, 60, 26) + ring(72, 160, 18, 40) + ring(168, 160, 18, 40)));

// 박수: 강아지가 앞발을 모아 짝짝
{
  const FUR = '#F4BE84';
  const paws = `<g ${rot(-14, 110, 186)}>${E(110, 186, 15, 22, FUR, sw(6))}</g><g ${rot(14, 130, 186)}>${E(130, 186, 15, 22, FUR, sw(6))}</g>` + E(108, 200, 5, 4, '#FFB0A8', NS) + E(132, 200, 5, 4, '#FFB0A8', NS);
  const d = dog({ eyes: 'happy', mouth: 'open', armsFront: true, armL: -62, armR: 62 }); void paws;
  save('baksu', svg({
    ground: ground(66, 226), defs: d.defs, body: d.body,
    detail: `<g stroke="#F59F00" stroke-width="5">${P('M92 150 l -14 -8 M88 164 l -16 0 M92 178 l -14 8 M148 150 l 14 -8 M152 164 l 16 0 M148 178 l 14 8')}</g>` + spark(202, 50) + spark(38, 58),
  }));
}

/* ---------------- 장난감·놀이 ---------------- */
const obj = (id, shape, { back = '', front = '', det = '', sh = [200, 200, 90], hi = '', g = ground(66) } = {}) =>
  save(id, svg({ ground: g, body: back + shape + front, clip: sil(shape), shade: shadow(sh[0], sh[1], sh[2], 0.12), hi, detail: det }));

// 요요: 원판 + 줄 + 손가락 고리
obj('yoyo', C(120, 152, 56, '#FF6B6B'), {
  back: P('M120 152 V 34', 'none', `stroke="${K}" ${sw(4)}`) + C(120, 30, 11, 'none', `stroke="${K}" ${sw(5)}`),
  front: C(120, 152, 34, '#FFD43B', sw(5)) + C(120, 152, 10, '#FFFFFF', sw(4)),
  det: `<g stroke="#FF6B6B" stroke-width="4" opacity=".8">${P('M50 136 q -10 16 0 32 M190 136 q 10 16 0 32')}</g>`,
  hi: hl(88, 120, 6, 14, 40, 0.6),
});

// 크레파스: 상자에 나란히 꽂힌 크레파스
{
  const cols = ['#FF6B6B', '#FFA94D', '#FFD43B', '#69DB7C', '#4DABF7', '#B197FC'];
  const sticks = cols.map((c, k) => { const x = 50 + k * 24; return R(x, 54 + (k % 2) * 10, 18, 110, 6, c) + P(`M${x} ${66 + (k % 2) * 10} L ${x + 9} ${42 + (k % 2) * 10} L ${x + 18} ${66 + (k % 2) * 10} Z`, c, sw(5)); }).join('');
  obj('keurepaseu', R(36, 122, 168, 92, 10, '#74C0FC'), {
    back: sticks,
    front: R(36, 122, 168, 24, 6, '#FFFFFF') + scallop(120, 178, 18, 7, 5, '#FFD43B', sw(4)),
    det: `<g stroke="#fff" stroke-width="4" opacity=".8">${P('M50 190 q 30 -10 60 0')}</g>`,
    sh: [210, 200, 80],
  });
}

// 나팔: 금색 나팔(끝이 활짝)
save('napal', svg({
  ground: ground(80, 214),
  body: tube('M40 128 H 146', 14, '#FFD43B') + tube('M70 128 C 70 96 120 96 120 128', 9, '#FFD43B') + R(26, 116, 18, 24, 6, '#FAB005') +
    P('M140 112 C 170 104 190 76 210 64 L 210 192 C 190 180 170 152 140 144 Z', '#FFD43B') + E(210, 128, 14, 64, '#FAB005') +
    R(84, 114, 10, 28, 3, '#FAB005', sw(4)) + R(104, 114, 10, 28, 3, '#FAB005', sw(4)),
  clip: '', shade: '', hi: hl(170, 104, 5, 14, 60, 0.6),
  detail: `<g stroke="#FF8787" stroke-width="5">${P('M226 76 l 10 -10 M230 128 h 10 M226 180 l 10 10')}</g>` + E(210, 128, 6, 40, '#E8890C', NS),
}));

// 스케이트: 끈 달린 부츠 + 은색 날
obj('seukeiteu', P('M66 40 L 122 40 L 126 124 C 160 130 188 142 192 164 L 192 178 L 58 178 L 62 96 Z', '#FFFFFF'), {
  back: '',
  front: R(50, 176, 150, 12, 6, '#ADB5BD') + P('M64 188 L 196 188 C 214 188 220 200 206 206 L 44 206', 'none', `stroke="${K}" ${sw(7)}`) +
    P('M80 196 V 188 M176 196 V 188', 'none', sw(5)) + R(60, 34, 66, 16, 6, '#FF9FCB'),
  det: `<g stroke-width="4">${P('M110 64 l -14 8 M96 64 l 14 8 M110 84 l -14 8 M96 84 l 14 8 M110 104 l -14 8 M96 104 l 14 8')}</g>` + C(170, 150, 6, '#FF9FCB', NS),
  sh: [200, 180, 80],
});

// 주사위: 세 면이 보이는 정육면체
save('jusawi', svg({
  ground: ground(76),
  body: P('M120 40 L 196 78 L 120 116 L 44 78 Z', '#FFFFFF') + P('M44 78 L 120 116 L 120 206 L 44 166 Z', '#F1F3F5') + P('M120 116 L 196 78 L 196 166 L 120 206 Z', '#E9ECEF'),
  clip: '', shade: '', hi: '',
  detail: E(120, 78, 11, 7, '#FF6B6B', NS) +
    C(66, 112, 6, K, NS) + C(98, 160, 6, K, NS) + C(82, 136, 6, K, NS) +
    C(140, 116, 6, K, NS) + C(176, 98, 6, K, NS) + C(140, 168, 6, K, NS) + C(176, 150, 6, K, NS),
}));

// 리본: 분홍 나비 리본
{
  const loops = P('M120 120 C 96 82 40 70 40 104 C 40 138 96 136 120 120 Z', '#FF8FB8') + P('M120 120 C 144 82 200 70 200 104 C 200 138 144 136 120 120 Z', '#FF8FB8');
  obj('ribon', loops, {
    back: P('M112 124 L 84 196 L 102 190 L 110 208 L 124 128 Z', '#F06595') + P('M128 124 L 156 196 L 138 190 L 130 208 L 116 128 Z', '#F06595'),
    front: E(120, 120, 16, 20, '#F06595'),
    det: P('M58 98 C 74 92 90 100 100 112 M182 98 C 166 92 150 100 140 112', 'none', `${sw(3.5)} opacity=".5"`),
    hi: hl(62, 92, 5, 10, 40, 0.6),
    sh: [190, 160, 70],
  });
}

// 마이크: 손에 쥐는 마이크
obj('maikeu', C(132, 78, 40, '#ADB5BD'), {
  back: P('M118 112 L 146 112 L 128 214 L 110 214 Z', '#4A3E5C'),
  front: R(100, 104, 64, 14, 7, '#FF6B6B', rot(18, 132, 111)),
  det: `<g stroke="#fff" stroke-width="3.5" opacity=".8">${P('M104 64 L 160 64 M98 80 L 166 80 M104 96 L 160 96 M118 44 L 118 112 M132 38 L 132 118 M146 44 L 146 112')}</g>` +
    `<g stroke="#B197FC" stroke-width="5">${P('M188 56 q 10 14 0 28 M202 46 q 16 24 0 48')}</g>`,
  hi: hl(114, 60, 5, 12, 40, 0.6),
  sh: [180, 120, 60],
});

// 원반: 날아가는 납작한 원반
save('wonban', svg({
  ground: ground(60, 214),
  body: E(136, 104, 76, 28, '#FFA94D', rot(-14, 136, 104)) + E(136, 112, 76, 22, '#FF922B', `${rot(-14, 136, 112)} stroke="${K}" ${sw(7)}`).replace('<ellipse', '<ellipse') + E(136, 100, 70, 22, '#FFA94D', `${rot(-14, 136, 100)} stroke="none"`),
  clip: '', shade: '', hi: '',
  detail: E(136, 100, 40, 12, 'none', `${rot(-14, 136, 100)} stroke="#FFD8A8" ${sw(4)}`) +
    `<g stroke="${K}" stroke-width="5" opacity=".4">${P('M24 140 h 30 M16 160 h 40 M34 180 h 26')}</g>`,
}));

// 리코더: 길쭉한 피리 + 구멍
obj('rikodeo', R(104, 40, 32, 170, 14, '#FFF3BF', rot(28, 120, 125)), {
  front: '',
  det: `<g ${rot(28, 120, 125)}>${R(104, 40, 32, 26, 12, '#E9C08F', sw(5))}${C(120, 88, 5, K, NS)}${C(120, 108, 5, K, NS)}${C(120, 128, 5, K, NS)}${C(120, 148, 5, K, NS)}${C(120, 168, 5, K, NS)}${R(110, 66, 20, 8, 3, K, NS)}</g>` +
    `<g stroke="#69DB7C" stroke-width="5">${P('M176 66 l 12 -6 M182 86 l 16 0')}</g>` + E(192, 58, 8, 6, '#69DB7C', `${sw(3.5)} ${rot(-20, 192, 58)}`) + P('M199 56 V 28 L 212 34', 'none', sw(4)),
  sh: [200, 200, 70],
});

// 트라이앵글: 세모 쇠 + 막대 + 땡 소리
save('teuraiaenggeul', svg({
  ground: ground(66, 220),
  body: P('M118 52 L 50 182 L 186 182 L 132 74', 'none', `stroke="${K}" ${sw(20)} stroke-linejoin="round" stroke-linecap="round"`) +
    P('M118 52 L 50 182 L 186 182 L 132 74', 'none', `stroke="#CED4DA" ${sw(8)} stroke-linejoin="round" stroke-linecap="round"`) +
    P('M118 52 V 22', 'none', `stroke="#FF6B6B" ${sw(5)}`) + tube('M200 92 L 150 140', 5, '#ADB5BD'),
  clip: '', shade: '', hi: '',
  detail: `<g stroke="#FFD43B" stroke-width="5">${P('M30 120 l -12 -6 M26 146 h -14 M204 140 l 14 0 M200 160 l 12 8')}</g>` + spark(206, 64),
}));

// 스키: 엇갈린 스키 판 두 개 + 폴
save('seuki', svg({
  ground: ground(80, 222),
  body: tube('M70 30 L 120 204', 5, '#868E96') + tube('M170 30 L 120 204', 5, '#868E96') +
    R(102, 20, 26, 196, 13, '#FF6B6B', rot(-22, 115, 118)) + R(112, 20, 26, 196, 13, '#4DABF7', rot(22, 125, 118)) +
    C(76, 52, 10, 'none', `stroke="${K}" ${sw(4)}`) + C(164, 52, 10, 'none', `stroke="${K}" ${sw(4)}`),
  clip: '', shade: '', hi: '',
  detail: R(108, 104, 14, 26, 3, '#4A3E5C', `stroke="none" ${rot(-22, 115, 117)}`) + R(118, 104, 14, 26, 3, '#4A3E5C', `stroke="none" ${rot(22, 125, 117)}`) +
    `<g fill="#fff" stroke="none">${C(70, 82, 4, '')}${C(190, 70, 4, '')}${C(40, 140, 4, '')}${C(206, 160, 4, '')}${C(60, 190, 3, '')}</g>`,
}));

// 물놀이: 물 위 튜브 + 첨벙 물방울 + 비치볼
{
  const water = P('M0 150 q 20 -12 40 0 q 20 12 40 0 q 20 -12 40 0 q 20 12 40 0 q 20 -12 40 0 q 20 12 40 0 L 240 224 L 0 224 Z', '#74C0FC');
  const drop = (x, y, s = 1) => P(`M${x} ${y - 12 * s} C ${x + 8 * s} ${y - 2 * s} ${x + 9 * s} ${y + 4 * s} ${x} ${y + 9 * s} C ${x - 9 * s} ${y + 4 * s} ${x - 8 * s} ${y - 2 * s} ${x} ${y - 12 * s} Z`, '#A5D8FF', sw(4));
  save('mullori', svg({
    ground: '',
    body: C(178, 92, 28, '#FFFFFF') + P('M178 64 C 166 76 166 108 178 120 C 190 108 190 76 178 64 Z', '#FF6B6B', sw(5)) + P('M150 92 C 162 84 194 84 206 92', 'none', sw(4)) +
      water + E(86, 152, 60, 26, '#FFD43B') + E(86, 148, 26, 10, '#74C0FC', sw(6)) + drop(36, 104) + drop(66, 86, 1.2) + drop(116, 92) + drop(140, 116, 0.9),
    clip: sil(water), shade: '', hi: hl(48, 140, 5, 10, 60, 0.6),
    detail: `<g stroke="#fff" stroke-width="5" opacity=".8">${P('M30 196 q 14 -8 28 0 M150 186 q 14 -8 28 0 M100 210 q 14 -8 28 0')}</g>` +
      `<g stroke="#FF6B6B" stroke-width="7" opacity=".9">${P('M46 152 L 52 166 M120 152 L 114 166 M70 172 L 72 178 M100 172 L 98 178')}</g>`,
  }));
}

report();
