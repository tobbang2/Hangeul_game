// 동물 1: 네발 동물(기본형 critter)
import { critter, save, report, E, C, P, tube, pair, scallop, rot, sw, NS, K, PAL } from './lib.mjs';

// 강아지: 하얀 몸 + 연갈색 늘어진 귀 + 살랑 꼬리(마스코트와 다른 색·귀)
save('gangaji', critter({
  col: '#FFFDF8', belly: '#FFF1DC',
  back: tube('M160 196 C 190 192 200 168 192 150', 10, '#FFFDF8'),
  front: pair('M70 72 C 44 76 36 118 48 140 C 56 152 74 146 78 128 C 84 108 86 86 70 74 Z', '#D9A877'),
  det: P('M113 141 Q 120 156 127 141', '#FF8FA3', sw(3)),
}));

// 고양이: 귤색 + 뾰족 귀 + 이마 줄무늬 + 수염
save('goyangi', critter({
  col: '#FFC078', belly: '#FFF3E0',
  back: pair('M72 84 L 66 36 L 108 62 Z', '#FFC078') + pair('M78 74 L 75 50 L 98 64 Z', '#FFB3C7', sw(5)) +
    tube('M160 198 C 196 196 204 160 186 140', 9, '#FFC078'),
  det: `<g opacity=".45" stroke-width="4.5">${P('M110 64 v12 M120 61 v15 M130 64 v12')}</g>` +
    `<g opacity=".5" stroke-width="2.5">${P('M84 128 L 58 122 M84 136 L 58 140 M156 128 L 182 122 M156 136 L 182 140')}</g>`,
}));

// 곰
save('gom', critter({
  col: '#B9773F', belly: '#E9C08F',
  back: C(72, 70, 22, '#B9773F') + C(168, 70, 22, '#B9773F') + C(72, 70, 11, '#E9C08F', sw(5)) + C(168, 70, 11, '#E9C08F', sw(5)),
}));

// 사자: 물결 갈기
save('saja', critter({
  col: '#FFC94D', belly: '#FFF0C2',
  back: scallop(120, 106, 74, 14, 14, '#E8892F') + tube('M162 200 C 196 200 206 184 200 166', 8, '#FFC94D') + C(200, 160, 11, '#E8892F'),
  front: C(76, 68, 14, '#FFC94D', sw(6)) + C(164, 68, 14, '#FFC94D', sw(6)),
}));

// 호랑이: 줄무늬
save('horangi', critter({
  col: '#FFA94D', belly: '#FFF6EC',
  back: C(74, 70, 19, '#FFA94D') + C(166, 70, 19, '#FFA94D') + C(74, 70, 9, '#FFF6EC', sw(5)) + C(166, 70, 9, '#FFF6EC', sw(5)) +
    tube('M160 198 C 196 196 206 166 192 146', 9, '#FFA94D'),
  det: `<g stroke-width="5">${P('M110 62 v12 M120 59 v16 M130 62 v12')}${P('M64 96 h16 M62 110 h14 M176 96 h-16 M178 110 h-14')}${P('M84 162 q 8 6 0 14 M156 162 q -8 6 0 14')}</g>`,
}));

// 코끼리: 큰 귀 + 긴 코
save('kokkiri', critter({
  col: '#B4C3E8', belly: '#DCE4F7', muzzle: false, eyeY: 100, gap: 24,
  back: pair('M70 82 C 24 62 14 128 34 150 C 50 168 76 150 78 128 Z', '#B4C3E8') + pair('M64 94 C 38 86 32 126 44 140 C 54 150 68 138 70 124 Z', '#F9C6D8', `${sw(5)}`),
  front: P('M106 118 C 104 150 100 172 112 186 C 124 196 142 190 140 176 C 132 180 124 176 124 164 C 126 148 132 132 134 118 Z', '#B4C3E8', sw(6)),
  det: `<g stroke-width="3" opacity=".5">${P('M112 140 h12 M112 154 h10')}</g>`,
}));

// 하마: 넓은 주둥이 + 콧구멍
save('hama', critter({
  col: '#B9A8E0', belly: '#DCD2F5', muzzle: false, eyeY: 92, gap: 24,
  back: C(76, 66, 13, '#B9A8E0') + C(164, 66, 13, '#B9A8E0'),
  front: E(120, 130, 50, 30, '#D6CAF5', sw(6)),
  det: E(102, 124, 5, 7, K, NS) + E(138, 124, 5, 7, K, NS) + P('M100 146 Q 120 156 140 146', 'none', sw(4)),
}));

// 원숭이: 큰 귀 + 살구색 얼굴
save('wonsungi', critter({
  col: '#A86B43', belly: '#FFD8B5', eyeY: 104,
  back: C(62, 112, 20, '#A86B43') + C(178, 112, 20, '#A86B43') + C(62, 112, 10, '#FFD8B5', sw(5)) + C(178, 112, 10, '#FFD8B5', sw(5)) +
    tube('M160 200 C 200 204 210 168 190 160 C 176 156 172 172 184 176', 8, '#A86B43'),
  front: P('M120 76 C 104 66 78 74 80 100 C 80 120 96 140 120 146 C 144 140 160 120 160 100 C 162 74 136 66 120 76 Z', '#FFD8B5', sw(5)),
}));

// 판다: 흰 몸 + 까만 귀·눈 무늬·발
save('panda', critter({
  col: '#FFFFFF', belly: '#FFFFFF', feetCol: PAL.black,
  back: C(70, 68, 20, PAL.black) + C(170, 68, 20, PAL.black) + E(76, 174, 16, 24, PAL.black, rot(20, 76, 174)) + E(164, 174, 16, 24, PAL.black, rot(-20, 164, 174)),
  front: E(98, 108, 15, 20, PAL.black, `${NS} ${rot(25, 98, 108)}`) + E(142, 108, 15, 20, PAL.black, `${NS} ${rot(-25, 142, 108)}`),
  muzzleCol: '#FFFFFF', cheek: true,
}));

// 돼지: 분홍 + 납작 코 + 꼬불 꼬리
save('dwaeji', critter({
  col: '#FFB8CC', belly: '#FFD6E2', muzzle: false,
  back: tube('M162 192 C 182 190 190 172 178 168 C 168 166 168 180 180 182', 6, '#FFB8CC'),
  front: pair('M74 74 L 70 46 L 102 64 Z', '#FFB8CC', sw(6)) + E(120, 132, 22, 15, '#FF8FAB', sw(5)),
  det: E(113, 132, 4, 6, K, NS) + E(127, 132, 4, 6, K, NS) + P('M110 152 Q 120 158 130 152', 'none', sw(3.5)),
}));

// 소: 흰 바탕 갈색 점 + 분홍 코 + 뿔
save('so', critter({
  col: '#FFFFFF', belly: '#FFFFFF', muzzle: false, eyeY: 102,
  back: pair('M74 70 C 66 54 70 42 80 40 C 80 52 86 60 90 64 Z', '#FFE8A8', sw(5)) + pair('M66 92 C 46 88 36 100 44 108 C 52 114 64 108 70 102 Z', '#FFFFFF', sw(6)) +
    tube('M164 196 C 190 196 198 180 194 164', 6, '#FFFFFF'),
  front: P('M150 72 C 170 76 176 98 160 104 C 148 108 140 92 150 72 Z', '#8B5A3C', NS) + E(96, 186, 14, 10, '#8B5A3C', NS) + E(146, 170, 10, 8, '#8B5A3C', NS) +
    E(120, 134, 30, 19, '#FFB3C2', sw(5)),
  det: E(110, 134, 4, 6, K, NS) + E(130, 134, 4, 6, K, NS),
}));

// 말: 긴 얼굴 + 갈기
save('mal', critter({
  col: '#C68A5A', belly: '#F0C9A0', muzzle: false, head: [120, 104, 46, 58], eyeY: 94, gap: 19,
  back: pair('M88 62 L 84 32 L 104 52 Z', '#C68A5A', sw(6)) + tube('M164 196 C 190 198 198 178 194 160', 8, '#7A4A2E'),
  front: P('M98 54 C 104 40 120 38 128 46 C 138 40 148 50 142 60 C 134 56 128 62 120 58 C 112 64 104 60 98 54 Z', '#7A4A2E', sw(5)) +
    E(120, 140, 34, 22, '#F0C9A0', sw(5)),
  det: E(108, 140, 4, 6, K, NS) + E(132, 140, 4, 6, K, NS),
}));

// 여우: 주황 + 흰 볼 + 끝이 까만 큰 귀 + 흰 꼬리 끝
save('yeou', critter({
  col: '#FF922B', belly: '#FFF6EC', muzzle: false, eyeY: 104,
  back: pair('M74 84 L 60 30 L 108 60 Z', '#FF922B') + pair('M70 54 L 60 30 L 82 44 Z', '#6B4B5E', sw(5)) +
    P('M160 200 C 196 206 214 172 200 150 C 192 170 176 174 164 178 Z', '#FF922B') + P('M200 150 C 192 166 186 170 180 172 C 196 172 206 164 200 150 Z', '#FFF6EC', sw(5)),
  front: P('M66 112 C 80 140 104 148 120 150 C 136 148 160 140 174 112 C 160 124 140 126 120 120 C 100 126 80 124 66 112 Z', '#FFF6EC', sw(5)),
  det: P('M113 128 Q 120 124 127 128 Q 120 136 113 128 Z', K, sw(3)) + P('M120 134 V 138 M120 138 Q 113 144 107 140 M120 138 Q 127 144 133 140', 'none', sw(3.5)),
}));

// 너구리: 회갈색 + 눈 가면 + 줄무늬 꼬리
save('neoguri', critter({
  col: '#A89A8E', belly: '#F4EEE8', eyeY: 106,
  back: C(74, 68, 17, '#A89A8E') + C(166, 68, 17, '#A89A8E') +
    P('M158 204 C 196 212 222 186 212 150 C 206 132 186 134 184 150 C 182 168 176 180 160 184 Z', '#A89A8E'),
  front: P('M66 102 C 76 90 104 92 120 104 C 136 92 164 90 174 102 C 168 120 140 124 120 116 C 100 124 72 120 66 102 Z', '#5F5466', NS) +
    E(120, 82, 14, 10, '#F4EEE8', NS),
  det: `<g stroke-width="7" stroke="#5F5466">${P('M186 150 L 210 146 M184 168 L 214 170 M176 184 L 200 194')}</g>`,
}));

// 사슴: 뿔 + 등의 흰 점
save('saseum', critter({
  col: '#D9A066', belly: '#FFF1DC', eyeY: 108,
  back: tube('M92 66 C 84 46 86 30 78 18 M86 42 C 76 40 68 34 64 26', 6, '#A86B43') + tube('M148 66 C 156 46 154 30 162 18 M154 42 C 164 40 172 34 176 26', 6, '#A86B43') +
    pair('M70 88 C 46 80 38 92 44 100 C 52 108 64 104 72 98 Z', '#D9A066', sw(6)),
  front: C(98, 168, 5, '#FFF6EC', NS) + C(144, 176, 6, '#FFF6EC', NS) + C(132, 196, 4, '#FFF6EC', NS),
}));

// 코알라: 큰 털 귀 + 큰 코
save('koalla', critter({
  col: '#B5B3C6', belly: '#E9E7F2', muzzle: false, eyeY: 104, gap: 22,
  back: C(64, 82, 28, '#B5B3C6') + C(176, 82, 28, '#B5B3C6') + C(64, 84, 15, '#F4F2FA', sw(5)) + C(176, 84, 15, '#F4F2FA', sw(5)),
  front: E(120, 124, 15, 19, '#5F5466', sw(4)),
  det: E(115, 116, 4, 6, '#fff', `${NS} opacity=".6"`) + P('M108 148 Q 120 154 132 148', 'none', sw(3.5)),
}));

// 다람쥐: 큰 꼬리 + 줄무늬
save('daramjwi', critter({
  col: '#D98E4A', belly: '#FFF1DC', eyeY: 110,
  back: P('M156 206 C 220 210 230 120 190 96 C 166 84 150 112 168 124 C 186 138 190 170 156 182 Z', '#D98E4A') +
    `<g stroke-width="5" fill="none">${P('M186 112 C 204 128 206 160 190 184')}</g>` +
    pair('M78 72 L 74 46 L 98 62 Z', '#D98E4A', sw(6)),
  det: `<g stroke-width="5" opacity=".55">${P('M120 60 v18 M108 64 v10 M132 64 v10')}</g>`,
}));

// 햄스터: 통통 볼 + 작은 귀
save('haemseuteo', critter({
  col: '#F5C48F', belly: '#FFF6EC', head: [120, 110, 64, 52], eyeY: 106, gap: 22,
  back: C(76, 66, 13, '#F5C48F') + C(164, 66, 13, '#F5C48F') + C(76, 66, 6, '#FFB3C7', NS) + C(164, 66, 6, '#FFB3C7', NS),
  front: E(82, 132, 22, 18, '#FFF6EC', NS) + E(158, 132, 22, 18, '#FFF6EC', NS),
}));

// 캥거루: 긴 귀 + 배 주머니의 아기
save('kaenggeoru', critter({
  col: '#D9A066', belly: '#F6DDBA', eyeY: 108,
  back: pair('M88 70 C 78 40 78 20 90 16 C 100 22 104 48 104 66 Z', '#D9A066') + P('M150 206 C 186 214 216 208 222 192 C 200 196 178 194 160 188 Z', '#D9A066'),
  front: E(120, 182, 13, 11, '#D9A066', sw(5)) + P('M92 186 Q 120 200 148 186 Q 148 210 120 214 Q 92 210 92 186 Z', '#F6DDBA', sw(5)),
  det: C(115, 181, 2.5, K, NS) + C(125, 181, 2.5, K, NS),
}));

report();
