// 4.5차 새 동사·감정·성질: 마스코트 강아지 연기 장면
import { svg, save, report, E, C, P, R, tube, scallop, rot, sw, NS, K, ground } from './lib.mjs';
import { dog } from './dog.mjs';

const lines = (d, x = '') => P(d, 'none', `${sw(5)} ${x}`);
const sparkle = (x, y, r = 10, col = '#FFD43B') => P(`M${x} ${y - r} Q ${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q ${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q ${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q ${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z`, col, sw(3.5));
const heart = (x, y, s = 1, col = '#FF8FA3') => P(`M${x} ${y + 10 * s} C ${x - 14 * s} ${y + 2 * s} ${x - 12 * s} ${y - 10 * s} ${x - 5 * s} ${y - 9 * s} C ${x - 2 * s} ${y - 9 * s} ${x} ${y - 6 * s} ${x} ${y - 5 * s} C ${x} ${y - 6 * s} ${x + 2 * s} ${y - 9 * s} ${x + 5 * s} ${y - 9 * s} C ${x + 12 * s} ${y - 10 * s} ${x + 14 * s} ${y + 2 * s} ${x} ${y + 10 * s} Z`, col, sw(3.5));
const drop = (x, y, col = '#74C0FC', s = 1) => P(`M${x} ${y} C ${x - 8 * s} ${y + 12 * s} ${x - 9 * s} ${y + 20 * s} ${x} ${y + 21 * s} C ${x + 9 * s} ${y + 20 * s} ${x + 8 * s} ${y + 12 * s} ${x} ${y} Z`, col, sw(3.5));
const qmark = (x, y, s = 1, col = '#B197FC') => P(`M${x - 10 * s} ${y - 8 * s} C ${x - 10 * s} ${y - 22 * s} ${x + 12 * s} ${y - 22 * s} ${x + 12 * s} ${y - 8 * s} C ${x + 12 * s} ${y + 2 * s} ${x} ${y} ${x} ${y + 10 * s}`, 'none', `stroke="${col}" ${sw(7 * s)}`) + C(x, y + 22 * s, 4.5 * s, col, NS);
const wheel = (x, y, r = 16) => C(x, y, r, '#4A3E5C') + C(x, y, r * 0.42, '#DEE2E6', sw(3));

function scene(id, o, { back = '', front = '', detail = '', g = ground(66, 226) } = {}) {
  const d = dog(o);
  save(id, svg({ ground: g, defs: d.defs, body: back + d.body + front, detail }));
}

// 타다: 장난감 자동차에 탄 강아지
scene('tada', { eyes: 'happy', mouth: 'open', armL: -30, armR: 30, armsFront: true, ty: 0 }, {
  front: P('M20 196 C 20 172 40 160 64 160 L 176 160 C 200 160 220 172 220 196 L 220 212 L 20 212 Z', '#FF8787') + wheel(64, 214, 18) + wheel(176, 214, 18) + R(200, 176, 18, 10, 4, '#FFE066', sw(4)),
  detail: lines('M226 120 h -14 M230 140 h -18', 'opacity=".4"'),
});
// 입다: 티셔츠를 입는 중
scene('ipda', { eyes: 'happy', mouth: 'closed', armL: 160, armR: -160, armsFront: true,
  hold: P('M80 160 L 60 176 L 52 206 L 74 210 L 78 196 L 80 240 L 160 240 L 162 196 L 166 210 L 188 206 L 180 176 L 160 160 C 148 170 92 170 80 160 Z', '#74C0FC', sw(6)) + C(120, 200, 10, '#FFD43B', sw(4)) }, {
  detail: lines('M38 70 q -8 10 0 20 M202 70 q 8 10 0 20', 'opacity=".5"'),
});
// 신다: 발을 들고 장화를 신음
scene('sinda', { eyes: 'open', mouth: 'tongue', armR: -20, armL: 10, footR: [16, -22], armsFront: true,
  hold: P('M150 196 L 176 196 L 178 232 L 196 236 C 204 238 204 252 194 252 L 150 252 Z', '#FFD43B', sw(6)) }, {});
// 쓰다: 모자를 머리에 얹음
scene('sseuda', { eyes: 'happy', mouth: 'open', armL: 165, armR: -165, armsFront: true,
  faceExtra: E(120, 34, 66, 12, '#FF8787') + P('M78 34 C 78 0 162 0 162 34 Z', '#FF8787') + R(80, 22, 80, 10, 4, '#FFD43B', sw(4)) }, {
  detail: lines('M60 14 l -6 -8 M180 14 l 6 -8', 'opacity=".5"'),
});
// 차다: 발로 공을 뻥
scene('chada', { eyes: 'open', mouth: 'open', tilt: -6, footR: [26, -26], armL: 50, armR: -30, tx: 0 }, {
  detail: C(196, 168, 20, '#FFFFFF', sw(5)) + P('M196 148 l 0 12 l 10 8 l -4 12 M196 160 l -10 8 l 4 12', 'none', sw(3.5)) + lines('M218 140 q 10 -6 16 -16 M224 162 h 14', 'opacity=".5"'),
});
// 열다: 문을 엶
scene('yeolda', { eyes: 'happy', mouth: 'open', armR: -80, armsFront: true, tx: -10 }, {
  back: R(160, 30, 70, 190, 4, '#E9ECEF') + P('M160 30 L 206 44 L 206 206 L 160 220 Z', '#C68A5A') + C(196, 128, 6, '#FFD43B', sw(3)),
  detail: lines('M226 96 q 8 18 0 36', 'opacity=".5"') + sparkle(200, 20, 8),
});
// 닫다: 문을 닫음
scene('datda', { eyes: 'open', mouth: 'closed', armR: -85, armsFront: true, tx: -12 }, {
  back: R(156, 30, 74, 190, 6, '#C68A5A') + R(168, 48, 50, 60, 4, '#B07A4C', sw(4)) + R(168, 124, 50, 74, 4, '#B07A4C', sw(4)) + C(166, 128, 6, '#FFD43B', sw(3)),
  detail: P('M140 64 L 150 64 M140 64 l 4 -4 M140 64 l 4 4', 'none', `${sw(4)} opacity=".5"`) + P('M232 40 V 210', 'none', `${sw(3)} opacity=".3"`),
});
// 심다: 흙에 새싹을 심음
scene('simda', { eyes: 'happy', mouth: 'closed', armL: -25, armR: 25, armsFront: true, ty: 2 }, {
  front: P('M30 232 C 50 200 90 194 120 194 C 150 194 190 200 210 232 Z', '#C68A5A') + tube('M120 198 V 178', 5, '#69DB7C') +
    P('M120 182 C 108 172 102 162 106 156 C 116 160 120 170 120 182 Z M120 180 C 132 170 138 160 134 154 C 124 158 120 168 120 180 Z', '#8CE99A', sw(4)),
  g: '',
});
// 자르다: 가위로 종이를 싹둑
scene('jareuda', { eyes: 'open', mouth: 'tongue', armL: 60, armR: -60, armsFront: true,
  hold: R(14, 170, 52, 64, 4, '#FFFFFF', sw(5)) + P('M40 170 V 234', 'none', `${sw(3)} stroke-dasharray="6 6"`) +
    P('M196 196 L 224 176 M196 196 L 224 212', 'none', `stroke="${K}" ${sw(12)}`) + P('M196 196 L 224 176 M196 196 L 224 212', 'none', `stroke="#DEE2E6" ${sw(5)}`) + C(196, 196, 9, '#FF6B6B', sw(4)) }, {});
// 줍다: 허리 숙여 도토리를 주움
scene('jupda', { eyes: 'open', mouth: 'open', tilt: 10, armR: -15, armsFront: true, tx: 0 }, {
  detail: P('M188 206 C 188 226 196 234 202 236 C 208 234 216 226 216 206 Z', '#D9A066', sw(4)) + P('M184 208 C 184 196 220 196 220 208 Z', '#8B5A3C', sw(4)) + sparkle(222, 180, 7),
});
// 안다: 곰 인형을 꼭 안음
scene('anda', { eyes: 'happy', mouth: 'closed', armL: -45, armR: 45, armsFront: true,
  hold: C(120, 196, 30, '#C68A5A', sw(5)) + C(98, 170, 10, '#C68A5A', sw(5)) + C(142, 170, 10, '#C68A5A', sw(5)) + C(120, 180, 22, '#C68A5A', sw(5)) +
    E(120, 188, 9, 7, '#E9C08F', NS) + C(112, 176, 3, K, NS) + C(128, 176, 3, K, NS) + C(120, 186, 3, K, NS) }, {
  detail: heart(36, 60, 1.2) + heart(206, 54, 1),
});
// 밀다: 상자를 힘껏 밂
scene('milda', { eyes: 'squeeze', mouth: 'grit', tilt: 10, armL: -70, armR: -90, armsFront: true, tx: -14, footL: [-12, 0] }, {
  front: R(160, 140, 72, 72, 6, '#E3B677') + P('M160 176 H 232', 'none', `${sw(4)} opacity=".4"`),
  detail: lines('M10 130 h 20 M6 160 h 22', 'opacity=".45"'),
});
// 만들다: 망치로 나무 집을 만듦
scene('mandeulda', { eyes: 'open', mouth: 'tongue', armR: -150, armsFront: true, tx: -8,
  hold: tube('M184 150 L 196 116', 5, '#A86B43') + R(182, 100, 30, 16, 4, '#ADB5BD', `${sw(4)} ${rot(20, 197, 108)}`) }, {
  front: R(150, 176, 74, 46, 4, '#E3B677') + P('M142 180 L 187 144 L 232 180 Z', '#FF8787') + R(176, 194, 20, 28, 3, '#A86B43', sw(4)),
  detail: sparkle(146, 132, 8) + lines('M218 118 l 8 -6 M222 132 l 10 0', 'opacity=".5"'),
});
// 찾다: 돋보기로 두리번
scene('chatda', { eyes: 'wide', mouth: 'o', armR: -150, armsFront: true,
  hold: tube('M184 150 L 166 128', 6, '#A86B43') + C(154, 112, 22, '#D0EBFF', sw(7)) }, {
  detail: qmark(38, 50, 1) + P('M200 216 l 6 -6 M212 220 l 8 -2', 'none', `${sw(3)} opacity=".4"`),
});
// 주다: 선물을 내밂
scene('juda', { eyes: 'happy', mouth: 'open', armL: -60, armR: -80, armsFront: true, tx: -10,
  hold: R(168, 160, 54, 46, 6, '#B197FC', sw(6)) + R(190, 160, 10, 46, 0, '#FF6B6B', sw(4)) + P('M195 160 C 182 140 170 148 180 158 Z M195 160 C 208 140 220 148 210 158 Z', '#FF6B6B', sw(4)) }, {
  detail: heart(212, 60, 1.1) + lines('M226 110 q 6 -10 0 -20', 'opacity=".4"'),
});
// 보다: 쌍안경으로 멀리
scene('boda', { eyes: 'open', mouth: 'o', armL: 150, armR: -150, armsFront: true,
  faceExtra: R(76, 84, 40, 32, 10, '#4A3E5C') + R(124, 84, 40, 32, 10, '#4A3E5C') + R(112, 92, 16, 14, 3, '#4A3E5C') + C(96, 100, 10, '#74C0FC', sw(3)) + C(144, 100, 10, '#74C0FC', sw(3)) }, {
  detail: sparkle(30, 40, 10) + sparkle(210, 30, 8) + P('M200 70 l 6 -4 l 6 4 M188 52 l 4 -3 l 4 3', 'none', `${sw(3)} opacity=".6"`),
});
// 걷다: 천천히 걸음 + 발자국
scene('geotda', { eyes: 'happy', mouth: 'closed', tilt: 3, armL: 20, armR: -20, footL: [-6, -6], footR: [6, 0], tx: 30 }, {
  detail: [[40, 214], [22, 200], [6, 214]].map(([x, y]) => E(x, y, 6, 4, '#A86B43', `stroke="none" opacity=".45"`)).join(''),
});
// 앉다: 의자에 앉음
scene('anjda', { eyes: 'happy', mouth: 'closed', ty: 4, footL: [-6, -4], footR: [6, -4] }, {
  back: R(40, 40, 160, 90, 14, '#69DB7C') + R(30, 200, 180, 22, 8, '#8CE99A') + P('M44 222 V 238 M196 222 V 238', 'none', sw(9)),
  g: '',
});
// 놀다: 바람개비를 들고 신나게
scene('nolda', { eyes: 'happy', mouth: 'open', armR: -160, armsFront: true,
  hold: tube('M176 146 L 184 90', 4, '#A86B43') + [0, 90, 180, 270].map(a => P('M184 86 L 184 58 L 208 74 Z', ['#FF6B6B', '#FFD43B', '#74C0FC', '#69DB7C'][a / 90], `${sw(4)} ${rot(a, 184, 86)}`)).join('') + C(184, 86, 5, '#fff', sw(3)) }, {
  detail: lines('M18 120 q 10 -8 20 0 M14 150 q 10 -8 20 0', 'opacity=".4"') + sparkle(36, 60, 9),
});
// 닦다: 접시를 반짝반짝
scene('dakda', { eyes: 'happy', mouth: 'closed', armL: -40, armR: 40, armsFront: true,
  hold: E(120, 214, 46, 22, '#FFFFFF', sw(6)) + E(120, 212, 28, 12, '#F1F3F5', sw(4)) + R(126, 196, 34, 22, 6, '#FFD43B', sw(4)) }, {
  detail: sparkle(44, 160, 10) + sparkle(200, 150, 8) + sparkle(210, 196, 6),
});
// 불다: 풍선을 후 불기
scene('bulda', { eyes: 'squeeze', mouth: 'o', blush: '#FF6B6B', armR: -150, armsFront: true,
  hold: E(196, 110, 34, 40, '#FF8FB8', sw(6)) + P('M164 136 L 152 142', 'none', sw(6)) }, {
  detail: lines('M40 90 q -10 6 -16 0 M36 110 q -10 6 -16 0', 'opacity=".4"'),
});
// 쌓다: 블록 탑 위에 하나 더
scene('ssata', { eyes: 'open', mouth: 'tongue', armR: -165, armsFront: true, tx: -14,
  hold: R(160, 112, 30, 24, 4, '#69DB7C', sw(5)) }, {
  front: R(186, 182, 44, 34, 4, '#FF6B6B') + R(190, 150, 36, 34, 4, '#74C0FC') + R(194, 120, 30, 32, 4, '#FFD43B'),
});
// 따다: 나뭇가지의 사과를 땀
scene('ttada', { eyes: 'happy', mouth: 'open', armR: -168, armsFront: true, s: 0.7, tx: 30, ty: 60 }, {
  back: P('M240 34 C 200 44 170 56 120 60', 'none', `stroke="${K}" ${sw(18)}`) + P('M240 34 C 200 44 170 56 120 60', 'none', `stroke="#A86B43" ${sw(6)}`) +
    scallop(196, 40, 48, 9, 9, '#69DB7C', '', 26) + P('M150 60 V 126 M206 50 V 92', 'none', sw(4)),
  front: C(150, 140, 16, '#FF6B6B') + C(206, 104, 14, '#FF6B6B') + E(146, 130, 4, 6, '#fff', 'opacity=".6" stroke="none"'),
  g: ground(54, 232),
});
// 날다: 작은 날개로 훨훨(상상 장면)
scene('nalda', { eyes: 'happy', mouth: 'open', tilt: -10, armL: 120, armR: -120, armsFront: true, ty: -6,
  behind: P('M70 160 C 30 120 10 140 20 170 C 34 186 56 180 70 172 Z', '#FFFFFF', sw(6)) + P('M170 160 C 210 120 230 140 220 170 C 206 186 184 180 170 172 Z', '#FFFFFF', sw(6)) }, {
  g: '', front: scallop(50, 220, 36, 7, 8, '#F1F3F5', '', 14) + scallop(190, 214, 30, 7, 7, '#F1F3F5', '', 12),
});
// 숨다: 덤불 뒤에 쏙
scene('sumda', { eyes: 'open', mouth: 'closed', headTilt: -10, ty: 30 }, {
  front: scallop(120, 196, 100, 12, 14, '#69DB7C', '', 44),
  detail: lines('M40 60 q 6 -8 12 0 M190 54 q 6 -8 12 0', 'opacity=".45"') + C(120, 30, 3, K, NS) + C(134, 26, 3, K, NS) + C(148, 30, 3, K, NS),
  g: '',
});
// 굽다: 오븐 장갑 + 갓 구운 빵 쟁반
scene('gupda', { eyes: 'happy', mouth: 'open', armL: -35, armR: 35, armsFront: true,
  faceExtra: scallop(120, 22, 28, 7, 7, '#FFFFFF', '', 18) + R(92, 34, 56, 14, 5, '#FFFFFF'),
  hold: R(56, 196, 128, 12, 5, '#ADB5BD') + P('M80 196 C 76 176 92 168 104 176 C 112 166 128 170 126 184 L 124 196 Z', '#E8A15A', sw(4)) +
    P('M128 196 C 124 176 140 168 152 176 C 160 166 176 170 174 184 L 172 196 Z', '#E8A15A', sw(4)) + E(60, 204, 14, 12, '#FF6B6B', sw(4)) + E(180, 204, 14, 12, '#FF6B6B', sw(4)) }, {
  detail: lines('M90 18 q -8 -8 0 -16 M118 14 q -8 -8 0 -16', 'opacity=".4" transform="translate(-50 160)"'),
});
// 키우다: 화분에 물 주기
scene('kiuda', { eyes: 'happy', mouth: 'closed', armR: -70, armsFront: true, tx: -12,
  hold: R(188, 166, 40, 30, 8, '#74C0FC', sw(5)) + P('M228 172 L 246 160', 'none', `stroke="${K}" ${sw(10)}`) }, {
  front: P('M178 186 L 226 186 L 218 226 L 186 226 Z', '#E8875A') + tube('M202 186 V 162', 4, '#40C057') + C(202, 154, 10, '#FF8FB8', sw(4)) + C(202, 154, 4, '#FFE066', NS),
  detail: [[222, 150], [230, 166], [216, 166]].map(([x, y]) => C(x, y, 3, '#74C0FC', NS)).join(''),
});

// 감정
scene('sinnada', { eyes: 'happy', mouth: 'open', armL: 150, armR: -150, armsFront: true, ty: -10, footL: [-10, -12], footR: [10, -12] }, {
  g: ground(46, 232),
  detail: [[30, 60, '#FF6B6B'], [210, 50, '#74C0FC'], [24, 140, '#FFD43B'], [214, 150, '#69DB7C'], [200, 100, '#FF8FB8']].map(([x, y, c], i) => R(x, y, 12, 8, 2, c, `stroke="none" ${rot(i * 35, x, y)}`)).join('') + sparkle(40, 100, 8),
});
scene('gunggeumhada', { eyes: 'open', mouth: 'closed', headTilt: -14, armR: -175, armsFront: true }, {
  detail: qmark(204, 50, 1.3) + qmark(34, 64, 0.9, '#74C0FC'),
});

// 성질
scene('keuda', { eyes: 'happy', mouth: 'open', armL: 95, armR: -95, armsFront: true }, {
  back: C(120, 132, 108, '#FFF3BF', `${sw(5)} stroke-dasharray="12 10"`),
  detail: P('M8 156 L 26 144 M8 156 L 26 168 M232 156 L 214 144 M232 156 L 214 168', 'none', `stroke="#F59F00" ${sw(6)}`),
});
scene('jakda', { eyes: 'wide', mouth: 'o', armR: -150, armsFront: true,
  hold: C(178, 136, 4, '#FF6B6B', sw(2)) + C(178, 136, 16, 'none', `stroke="#F59F00" ${sw(4)} stroke-dasharray="5 5"`) }, {
  detail: P('M200 60 L 186 72 M200 60 l -2 10 M200 60 l -10 2 M224 92 L 206 98 M224 92 l -8 -6 M224 92 l -8 8', 'none', `stroke="#F59F00" ${sw(4)}`),
});
scene('ppareuda', { eyes: 'happy', mouth: 'open', tilt: -10, armL: 70, armR: -40, ty: -4, tx: 34 }, {
  front: R(40, 224, 160, 12, 6, '#FF8787') + C(64, 238, 7, '#4A3E5C') + C(176, 238, 7, '#4A3E5C'),
  detail: lines('M4 110 h 40 M0 140 h 46 M8 170 h 36 M10 200 h 26', 'opacity=".5"'),
  g: '',
});
scene('neurida', { eyes: 'closed', mouth: 'closed', armL: 10, armR: -10, tx: 36 }, {
  front: C(42, 206, 18, '#E599F7') + P('M20 222 C 20 214 34 214 60 222 Z', '#FFE3C2', sw(5)) + tube('M24 216 L 18 196', 3, '#FFE3C2'),
  detail: P('M60 226 h 10 M80 226 h 10', 'none', `${sw(3)} opacity=".3"`) + P('M184 60 h 12 l -12 12 h 12', 'none', `stroke="#748FFC" ${sw(4)}`),
});
scene('nopda', { eyes: 'happy', mouth: 'open', armL: 150, armR: -150, armsFront: true, s: 0.46, tx: 92, ty: 0 }, {
  back: R(96, 110, 48, 120, 4, '#E3B677') + P('M96 140 H 144 M96 170 H 144 M96 200 H 144', 'none', `${sw(4)} opacity=".35"`) + scallop(40, 150, 26, 6, 6, '#F1F3F5') + scallop(196, 170, 24, 6, 6, '#F1F3F5'),
  detail: P('M20 220 V 30 M14 40 l 6 -10 l 6 10 M14 210 l 6 10 l 6 -10', 'none', `stroke="#F59F00" ${sw(4)}`),
  g: ground(40, 232),
});
scene('bakda', { eyes: 'happy', mouth: 'open', armR: -120, armsFront: true, tx: -10,
  hold: R(186, 150, 30, 18, 5, '#4A3E5C', rot(-30, 200, 160)) }, {
  back: P('M206 120 L 240 60 L 240 200 Z', '#FFF3BF', 'stroke="none" opacity=".9"'),
  detail: P('M40 50 v -16 M18 64 l -12 -8 M62 64 l 12 -8', 'none', `stroke="#FFD43B" ${sw(6)}`) + C(40, 70, 14, '#FFD43B', sw(4)),
});
scene('eodupda', { eyes: 'wide', mouth: 'o' }, {
  front: R(0, 0, 240, 240, 0, '#2B2F55', 'stroke="none" opacity=".72"'),
  detail: E(98, 92, 9, 11, '#FFFFFF', NS) + E(142, 92, 9, 11, '#FFFFFF', NS) + C(98, 94, 4, K, NS) + C(142, 94, 4, K, NS) +
    P('M206 20 C 192 22 184 34 186 46 C 188 58 200 64 212 62 C 202 56 198 46 200 38 C 202 30 206 24 206 20 Z', '#FFE066', sw(3)),
  g: '',
});
scene('dalda', { eyes: 'happy', mouth: 'tongue', armR: -150, armsFront: true,
  hold: tube('M184 150 L 170 122', 4, '#FFFFFF') + C(164, 108, 18, '#FF8FB8', sw(5)) + P('M164 108 m -8 0 a 8 8 0 1 1 8 8', 'none', `stroke="#fff" ${sw(4)}`) }, {
  detail: heart(36, 60, 1.1) + heart(206, 40, 0.9, '#FFB3D9'),
});
scene('maepda', { eyes: 'squeeze', mouth: 'open', blush: '#FF6B6B', armL: 150, armsFront: true,
  hold: P('M58 140 C 50 120 52 104 64 96 C 70 112 70 128 66 142 Z', '#FF6B6B', sw(4)) + tube('M64 96 L 70 86', 3, '#40C057') }, {
  detail: P('M120 140 C 110 160 130 166 120 186 C 140 176 132 160 142 150 C 150 168 160 166 156 150', '#FFA94D', `stroke="#FF6B6B" ${sw(3)} transform="translate(0 -2)"`) + drop(32, 40, '#A5D8FF') + drop(208, 30, '#A5D8FF', 0.8),
});
scene('gilda', { eyes: 'wide', mouth: 'open', armL: 80, armR: -80, armsFront: true }, {
  front: P('M10 196 C 40 186 60 180 80 182', 'none', `stroke="${K}" ${sw(22)}`) + P('M160 182 C 180 180 200 186 230 196', 'none', `stroke="${K}" ${sw(22)}`) +
    P('M10 196 C 40 186 60 180 80 182', 'none', `stroke="#B197FC" ${sw(9)}`) + P('M160 182 C 180 180 200 186 230 196', 'none', `stroke="#B197FC" ${sw(9)}`),
  detail: P('M8 220 H 232 M8 214 v 12 M232 214 v 12', 'none', `stroke="#F59F00" ${sw(4)}`),
});
report();
