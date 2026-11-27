// 행동·감정·성질 낱말: 마스코트 강아지가 연기하는 장면
import { svg, save, report, E, C, P, R, tube, scallop, rot, sw, NS, ground } from './lib.mjs';
import { dog } from './dog.mjs';

const note = (x, y, col = '#B197FC') => E(x, y, 9, 7, col, `${sw(4)} ${rot(-20, x, y)}`) + P(`M${x + 8} ${y - 2} V ${y - 30} Q ${x + 20} ${y - 24} ${x + 22} ${y - 14}`, 'none', sw(4));
const sparkle = (x, y, r = 10, col = '#FFD43B') => P(`M${x} ${y - r} Q ${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q ${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q ${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q ${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z`, col, sw(3.5));
const drop = (x, y, col = '#74C0FC', s = 1) => P(`M${x} ${y} C ${x - 8 * s} ${y + 12 * s} ${x - 9 * s} ${y + 20 * s} ${x} ${y + 21 * s} C ${x + 9 * s} ${y + 20 * s} ${x + 8 * s} ${y + 12 * s} ${x} ${y} Z`, col, sw(3.5));
const heart = (x, y, s = 1, col = '#FF8FA3') => P(`M${x} ${y + 10 * s} C ${x - 14 * s} ${y + 2 * s} ${x - 12 * s} ${y - 10 * s} ${x - 5 * s} ${y - 9 * s} C ${x - 2 * s} ${y - 9 * s} ${x} ${y - 6 * s} ${x} ${y - 5 * s} C ${x} ${y - 6 * s} ${x + 2 * s} ${y - 9 * s} ${x + 5 * s} ${y - 9 * s} C ${x + 12 * s} ${y - 10 * s} ${x + 14 * s} ${y + 2 * s} ${x} ${y + 10 * s} Z`, col, sw(3.5));
const lines = (d, x = '') => P(d, 'none', `${sw(5)} ${x}`);

function scene(id, o, { back = '', front = '', detail = '', g = ground(66, 226) } = {}) {
  const d = dog(o);
  save(id, svg({ ground: g, defs: d.defs, body: back + d.body + front, detail }));
}

// 먹다: 숟가락 + 밥그릇
scene('meokda', {
  eyes: 'happy', mouth: 'open', armR: -150, armL: 20, armsFront: true,
  hold: tube('M184 150 L 146 140', 5, '#DEE2E6') + E(138, 138, 12, 8, '#DEE2E6', sw(4)) +
    P('M44 204 Q 44 244 84 244 Q 124 244 124 204 Z', '#74C0FC', sw(6)) + scallop(84, 202, 34, 8, 6, '#FFFFFF', sw(5), 12),
}, { detail: lines('M188 80 l 14 -8 M194 100 l 16 0', 'opacity=".6"') });

// 마시다: 컵
scene('masida', {
  eyes: 'happy', mouth: 'closed', armR: -140, armsFront: true,
  hold: `<g ${rot(-35, 160, 140)}>` + R(136, 112, 40, 52, 8, '#74C0FC', sw(6)) + R(140, 116, 32, 14, 4, '#E7F5FF', NS) + '</g>',
}, { detail: drop(196, 52) + drop(212, 78, '#74C0FC', 0.7) });

// 자다: 잠옷 모자 + Zzz
scene('jada', {
  eyes: 'closed', mouth: 'closed', headTilt: 10,
  faceExtra: P('M76 56 C 96 26 150 22 168 46 C 186 30 206 26 214 10 C 214 34 196 52 172 60 Z', '#748FFC', sw(6)) + C(214, 10, 11, '#FFFFFF', sw(5)) + R(70, 50, 104, 18, 9, '#FFFFFF', sw(5)),
}, { detail: lines('M184 92 h 18 l -18 20 h 18 M206 66 h 12 l -12 14 h 12 M222 46 h 8 l -8 10 h 8', `stroke="#748FFC"`) });

// 달리다
scene('dallida', {
  eyes: 'open', mouth: 'open', tilt: 8, armR: -60, armL: 60, footL: [-16, -14], footR: [16, 0], tx: 30,
}, { detail: lines('M10 110 h 36 M4 140 h 40 M14 170 h 30', 'opacity=".45"') + drop(56, 50, '#A5D8FF', 0.8) });

// 춤추다
scene('chumchuda', {
  eyes: 'happy', mouth: 'open', tilt: -6, headTilt: -6, armL: 150, armR: -150, armsFront: true, footR: [12, -14],
}, { detail: note(24, 70, '#FF8FB8') + note(204, 60, '#74C0FC') + sparkle(210, 150, 9) + sparkle(30, 160, 8, '#FF8FB8') });

// 노래하다: 마이크 + 음표
scene('noraehada', {
  eyes: 'happy', mouth: 'open', armR: -150, armsFront: true,
  hold: tube('M184 150 L 156 150', 7, '#868E96') + C(146, 150, 12, '#4A3E5C', sw(5)),
}, { detail: note(30, 70, '#FF8FB8') + note(200, 46, '#B197FC') + note(214, 120, '#74C0FC') });

// 헤엄치다: 물결 위로 머리
scene('heeomchida', {
  eyes: 'happy', mouth: 'open', armL: 140, armR: -100, armsFront: true, ty: 20,
}, {
  g: '',
  front: P('M0 168 q 20 -14 40 0 q 20 14 40 0 q 20 -14 40 0 q 20 14 40 0 q 20 -14 40 0 q 20 14 40 0 L 240 240 L 0 240 Z', '#74C0FC', sw(6)),
  detail: drop(28, 120) + drop(214, 110, '#74C0FC', 0.8) + lines('M40 200 q 14 -8 28 0 M150 214 q 14 -8 28 0', `stroke="#fff" opacity=".8"`),
});

// 그리다: 크레용 + 그림 종이
scene('geurida', {
  eyes: 'open', mouth: 'tongue', armR: -80, armsFront: true, s: 0.78, tx: -6, ty: 30,
  hold: `<g ${rot(-20, 210, 180)}>` + R(200, 170, 34, 14, 5, '#FF6B6B', sw(5)) + '</g>',
}, {
  back: `<g ${rot(6, 196, 120)}>` + R(150, 50, 86, 116, 6, '#FFFFFF') + C(176, 80, 12, '#FFD43B', sw(4)) + P('M160 150 L 182 118 L 198 136 L 210 122 L 226 150 Z', '#69DB7C', sw(4)) + '</g>',
});

// 던지다: 날아가는 공
scene('deonjida', {
  eyes: 'open', mouth: 'open', armR: -160, armL: 30, armsFront: true, tx: 4,
}, { detail: C(200, 44, 18, '#FF6B6B', sw(5)) + P('M184 40 Q 200 30 216 44', 'none', `stroke="#fff" ${sw(4)}`) + lines('M166 70 q 8 -10 18 -14 M160 54 q 6 -8 14 -12', 'opacity=".5"') });

// 인사하다: 손 흔들기
scene('insahada', {
  eyes: 'happy', mouth: 'open', armR: -150, armsFront: true,
}, { detail: lines('M188 104 q 10 -6 8 -18 M202 112 q 14 -8 12 -26', 'opacity=".6"') });

// 씻다: 머리 위 거품 + 비눗방울
scene('ssitda', {
  eyes: 'happy', mouth: 'closed', armL: 150, armsFront: true,
  faceExtra: scallop(96, 40, 24, 8, 7, '#FFFFFF', sw(5)) + scallop(140, 36, 28, 8, 7, '#FFFFFF', sw(5)) + scallop(176, 54, 18, 7, 6, '#FFFFFF', sw(5)),
  hold: R(42, 124, 34, 24, 8, '#FFE066', sw(5)),
}, { detail: C(206, 120, 12, '#E7F5FF', sw(4)) + C(222, 92, 7, '#E7F5FF', sw(3.5)) + C(26, 170, 9, '#E7F5FF', sw(4)) + C(16, 140, 5, '#E7F5FF', sw(3)) });

// 읽다: 펼친 책
scene('ikda', {
  eyes: 'open', mouth: 'closed', armL: -20, armR: 20, armsFront: true,
  hold: P('M120 196 C 104 184 80 182 62 188 L 62 236 C 80 230 104 232 120 242 C 136 232 160 230 178 236 L 178 188 C 160 182 136 184 120 196 Z', '#FFFFFF', sw(6)) +
    P('M120 196 V 242', 'none', sw(4)) + lines('M74 202 q 18 -4 36 2 M74 216 q 18 -4 36 2 M130 204 q 18 -6 36 -2 M130 218 q 18 -6 36 -2', 'opacity=".4"') +
    E(62, 206, 10, 12, '#F4BE84', sw(5)) + E(178, 206, 10, 12, '#F4BE84', sw(5)),
});

// 기쁘다
scene('gippeuda', {
  eyes: 'happy', mouth: 'open', armL: 150, armR: -150, armsFront: true,
}, { detail: heart(30, 70, 1.3) + heart(212, 56, 1.1) + sparkle(204, 130, 10) + sparkle(30, 140, 8, '#B197FC') });

// 슬프다: 눈물
scene('seulpeuda', {
  eyes: 'teary', brows: 'sad', mouth: 'frown', headTilt: 8,
  faceExtra: P('M86 116 C 80 128 80 136 86 138 C 92 136 92 128 86 116 Z', '#74C0FC', sw(3.5)),
}, { detail: '' });

// 화나다: 김 + 찡그림
scene('hwanada', {
  eyes: 'open', brows: 'angry', mouth: 'grit', blush: '#FF6B6B', armL: 40, armR: -40,
}, { detail: scallop(32, 40, 14, 6, 5, '#E9ECEF', sw(4)) + scallop(208, 36, 16, 6, 5, '#E9ECEF', sw(4)) + lines('M190 62 l 8 8 M204 60 l -4 10 M198 74 l 10 -4', `stroke="#FF6B6B"`) });

// 놀라다: 느낌표
scene('nollada', {
  eyes: 'wide', mouth: 'o', armL: 110, armR: -110, armsFront: true,
}, { detail: R(198, 6, 14, 36, 7, '#FF6B6B', sw(4)) + C(205, 54, 7, '#FF6B6B', sw(4)) + lines('M30 50 l 12 12 M18 80 h 16 M44 30 l 4 14', 'opacity=".6"') });

// 무섭다: 덜덜
scene('museopda', {
  eyes: 'tiny', brows: 'sad', mouth: 'wavy', armL: -40, armR: 40, armsFront: true,
  faceExtra: lines('M96 52 V 72 M110 46 V 70 M124 46 V 70 M138 50 V 72', `stroke="#748FFC" opacity=".7"`),
}, { detail: lines('M14 120 l 8 8 l -8 8 l 8 8 M226 120 l -8 8 l 8 8 l -8 8', 'opacity=".55"') });

// 배고프다: 배를 잡고 꼬르륵
scene('baegopeuda', {
  eyes: 'open', brows: 'sad', mouth: 'wavy', armL: -38, armR: 38, armsFront: true, tx: 6,
}, {
  detail: C(196, 40, 26, '#FFFFFF', sw(4)) + C(170, 80, 7, '#FFFFFF', sw(3.5)) + C(160, 98, 4, '#FFFFFF', sw(3)) +
    P('M182 46 Q 182 64 196 64 Q 210 64 210 46 Z', '#FFA94D', sw(3.5)) + scallop(196, 44, 12, 6, 4, '#FFFFFF', sw(3), 5) +
    lines('M196 176 q 8 -10 16 0 q 8 10 16 0', 'opacity=".55"'),
});

// 아프다: 체온계 + 얼음주머니 + 반창고
scene('apeuda', {
  eyes: 'teary', brows: 'sad', mouth: 'wavy', blush: '#FF6B6B',
  faceExtra: R(82, 30, 76, 26, 13, '#A5D8FF', sw(5)) + R(150, 140, 40, 7, 3.5, '#FFFFFF', `${sw(3.5)} ${rot(-20, 150, 144)}`) + C(190, 128, 6, '#FF6B6B', sw(3)) +
    `<g ${rot(-30, 64, 110)}>${R(46, 102, 34, 16, 6, '#FFD8A8', sw(4))}${P('M58 106 v 8 M68 106 v 8', 'none', sw(2.5))}</g>`,
});

// 부끄럽다: 두 손으로 볼을 가림
scene('bukkeureopda', {
  eyes: 'happy', mouth: 'closed', blush: '#FF6B6B', armL: 160, armR: -160, armsFront: true,
}, { detail: heart(28, 70, 0.9) + heart(214, 76, 0.8) + drop(196, 30, '#A5D8FF', 0.7) });

// 뜨겁다: 김 나는 그릇
scene('tteugeopda', {
  eyes: 'squeeze', mouth: 'tongue', blush: '#FF6B6B', armL: -25, armR: 25, armsFront: true,
  hold: P('M70 196 Q 70 244 120 244 Q 170 244 170 196 Z', '#FF6B6B', sw(6)) + R(62, 190, 116, 12, 6, '#FF8787', sw(5)),
}, { detail: lines('M98 30 q -10 -10 0 -20 q 10 -10 0 -20 M120 34 q -10 -10 0 -20 q 10 -10 0 -20 M142 30 q -10 -10 0 -20 q 10 -10 0 -20', `stroke="#FF8787" opacity=".8" transform="translate(0 4)"`) + drop(26, 80, '#A5D8FF') + drop(212, 90, '#A5D8FF', 0.8) });

// 차갑다: 얼음 + 덜덜
scene('chagapda', {
  eyes: 'squeeze', brows: 'sad', mouth: 'grit', armL: -25, armR: 25, armsFront: true,
  faceExtra: lines('M98 50 V 66 M114 46 V 64 M128 46 V 64 M142 50 V 66', `stroke="#74C0FC"`),
  hold: P('M84 186 L 120 172 L 156 186 L 120 200 Z', '#E7F5FF', sw(5)) + P('M84 186 L 120 200 L 120 240 L 84 226 Z', '#A5D8FF', sw(5)) + P('M120 200 L 156 186 L 156 226 L 120 240 Z', '#74C0FC', sw(5)),
}, { detail: lines('M14 110 l 8 8 l -8 8 l 8 8 M226 110 l -8 8 l 8 8 l -8 8', 'opacity=".55"') + sparkle(30, 50, 9, '#D0EBFF') + sparkle(206, 46, 11, '#D0EBFF') });

// 무겁다: 큰 돌
scene('mugeopda', {
  eyes: 'squeeze', mouth: 'grit', armL: 35, armR: -35, armsFront: true, footL: [-8, 0], footR: [8, 0],
  hold: P('M36 222 C 30 196 52 176 78 178 C 92 164 124 162 140 172 C 168 166 200 182 204 208 C 210 232 186 246 150 244 C 120 248 80 248 58 242 C 42 238 38 232 36 222 Z', '#ADB5BD', sw(6)) +
    E(84, 192, 12, 6, '#fff', `${rot(-15, 84, 192)} opacity=".55"`) + P('M120 200 l 14 10 M150 220 l 12 -6', 'none', `${sw(4)} opacity=".4"`) +
    E(48, 196, 11, 13, '#F4BE84', sw(5)) + E(194, 196, 11, 13, '#F4BE84', sw(5)),
}, { detail: drop(30, 70, '#A5D8FF') + drop(210, 60, '#A5D8FF', 0.8) + lines('M14 160 h 14 M212 160 h 14', 'opacity=".5"') });

// 가볍다: 깃털 하나를 사뿐히
scene('gabyeopda', {
  eyes: 'happy', mouth: 'open', armR: -150, armsFront: true,
  hold: `<g ${rot(30, 190, 110)}>` + P('M190 140 C 170 110 172 80 190 54 C 208 80 210 110 190 140 Z', '#FFFFFF', sw(5)) + P('M190 140 V 60', 'none', sw(3)) + '</g>',
}, { detail: P('M30 70 C 20 56 22 42 32 30 C 42 42 42 56 30 70 Z', '#E7F5FF', sw(4)) + lines('M200 26 q 8 4 14 0 M18 120 q 8 4 14 0', 'opacity=".4"') });

report();
