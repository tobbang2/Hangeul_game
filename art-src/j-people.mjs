// 사람·가족·직업 + 문장 주인공 연아(일반적인 아이 모습, 실제 아이를 닮게 그리지 않음)
import { save, report, E, C, P, R, tube, sw, NS, K, scallop } from './lib.mjs';
import { person, HAIR, glasses, SKIN } from './person.mjs';

const BROWN = '#8B5A3C', DARK = '#5B4636', GRAY = '#CED4DA';

save('eomma', person({ hairBack: HAIR.longBack(BROWN), hairFront: HAIR.fringe(BROWN), outfit: '#FF9FCB', outfit2: '#FF9FCB', shoes: '#E8505B',
  body: P('M84 138 C 76 168 66 196 64 210 L 176 210 C 174 196 164 168 156 138 C 146 132 94 132 84 138 Z', '#FF9FCB'),
  legs: E(102, 220, 12, 6, '#E8505B', sw(5)) + E(138, 220, 12, 6, '#E8505B', sw(5)), face: C(73, 102, 4, '#FFD43B', NS) + C(167, 102, 4, '#FFD43B', NS) }));
save('appa', person({ hairFront: HAIR.short(DARK), outfit: '#74C0FC', outfit2: '#4A5878',
  over: P('M114 138 L 120 176 L 126 138 Z', '#FF6B6B', sw(4)) }));
save('halmeoni', person({ hairFront: HAIR.bun(GRAY), outfit: '#B197FC', outfit2: '#9775FA', face: glasses(),
  over: P('M120 140 V 204', 'none', sw(4)) + C(112, 158, 3, '#fff', sw(2)) + C(112, 178, 3, '#fff', sw(2)) }));
save('harabeoji', person({ hairFront: HAIR.side(GRAY) + P('M86 60 C 100 44 140 44 154 60', 'none', `stroke="${GRAY}" ${sw(5)}`), outfit: '#C4925E', outfit2: '#6B5B73', face: glasses() + P('M104 104 Q 112 100 120 104 Q 128 100 136 104', 'none', `stroke="${GRAY}" ${sw(6)}`),
  hold: tube('M168 190 V 222', 5, '#A86B43') + P('M168 190 C 168 178 182 176 184 188', 'none', sw(6)) }));
// 아기: 머리 크고 앉은 모습
save('agi', person({ hairFront: HAIR.curl(BROWN), outfit: '#FFE066', eyeS: 0.85,
  body: E(120, 174, 44, 36, '#FFE066'), armL: 'M86 160 C 78 168 76 176 78 184', armR: 'M154 160 C 162 168 164 176 162 184',
  legs: E(94, 206, 18, 12, '#FFE066') + E(146, 206, 18, 12, '#FFE066'),
  face: '', mouth: 'smile', hold: C(120, 112, 9, '#FF8FB8', sw(4)) + R(112, 116, 16, 6, 3, '#FF8FB8', sw(3)) }));
save('chingu', person({ hairFront: HAIR.fringe('#6B4B3E'), outfit: '#FFD43B', outfit2: '#5C9BF5', mouth: 'open',
  armR: 'M152 148 C 168 136 176 118 178 100', back: R(80, 136, 80, 60, 14, '#69DB7C') }));
save('seonsaengnim', person({ hairBack: P('M70 80 C 64 104 66 124 74 132 L 166 132 C 174 124 176 104 170 80 Z', '#6B4B3E'), hairFront: HAIR.fringe('#6B4B3E'), outfit: '#8CE99A', outfit2: '#5B6B8C', face: glasses(),
  hold: R(140, 168, 40, 30, 4, '#FF8787', sw(5)) + P('M160 168 V 198', 'none', sw(3)) }));
save('uisa', person({ hairFront: HAIR.short(DARK), outfit: '#FFFFFF', outfit2: '#74C0FC',
  over: P('M98 140 C 96 166 110 176 120 176 C 130 176 144 166 142 140', 'none', sw(4)) + C(120, 180, 8, '#ADB5BD', sw(4)) + P('M120 138 V 204', 'none', `${sw(3)} opacity=".5"`) }));
save('ganhosa', person({ hairBack: HAIR.longBack('#6B4B3E'), hairFront: HAIR.fringe('#6B4B3E'), outfit: '#FFC9E6', outfit2: '#FFC9E6',
  headTop: P('M92 52 L 96 34 L 144 34 L 148 52 C 130 46 110 46 92 52 Z', '#FFFFFF', sw(5)) + P('M114 42 h 12 M120 36 v 12', 'none', `stroke="#FF6B6B" ${sw(4)}`),
  hold: R(140, 166, 34, 40, 4, '#E7F5FF', sw(5)) + R(150, 162, 14, 8, 2, '#ADB5BD', sw(3)) }));
save('sobanggwan', person({ outfit: '#F4C26B', outfit2: '#F4C26B',
  headTop: P('M66 74 C 66 36 98 26 120 26 C 142 26 174 36 174 74 L 186 80 L 54 80 Z', '#FF6B6B') + R(108, 40, 24, 18, 4, '#FFD43B', sw(4)),
  over: R(84, 168, 72, 10, 0, '#E7F5FF', sw(4)) }));
save('gyeongchalgwan', person({ outfit: '#4A5A8C', outfit2: '#3B4A78',
  headTop: P('M70 66 C 72 40 168 40 170 66 Z', '#4A5A8C') + R(64, 62, 112, 14, 7, '#3B4A78') + P('M120 46 l 8 6 l -3 9 h -10 l -3 -9 Z', '#FFD43B', sw(3)),
  over: P('M106 156 l 6 5 l -2 8 h -8 l -2 -8 Z', '#FFD43B', sw(3)) }));
save('yorisa', person({ hairFront: HAIR.short(DARK), outfit: '#FFFFFF', outfit2: '#4A3E5C',
  headTop: scallop(120, 26, 30, 7, 7, '#FFFFFF', '', 22) + R(86, 40, 68, 18, 6, '#FFFFFF'),
  over: C(110, 160, 3, K, NS) + C(110, 178, 3, K, NS) + C(130, 160, 3, K, NS) + C(130, 178, 3, K, NS),
  hold: tube('M168 190 L 186 150', 5, '#ADB5BD') + E(188, 142, 12, 9, '#ADB5BD', sw(5)) }));
save('nongbu', person({ hairFront: HAIR.short(DARK), outfit: '#FFFFFF', outfit2: '#5C7CFA',
  headTop: E(120, 54, 76, 14, '#F4D38A') + P('M86 54 C 88 22 152 22 154 54 Z', '#F4D38A') + R(86, 44, 68, 8, 3, '#FF6B6B', sw(3)),
  over: P('M90 160 L 150 160 L 156 206 L 84 206 Z', '#5C7CFA', sw(5)),
  hold: tube('M70 190 C 76 200 82 210 90 216', 6, '#FF922B') + P('M68 186 C 58 174 64 166 70 176 C 72 164 82 166 76 182 Z', '#69DB7C', sw(4)) }));
save('hwaga', person({ hairFront: HAIR.short('#6B4B3E'), outfit: '#74C0FC', outfit2: '#5B6B8C',
  headTop: E(112, 46, 48, 16, '#FF6B6B', 'transform="rotate(-12 112 46)"') + C(110, 32, 5, '#FF6B6B', sw(4)),
  hold: E(68, 196, 28, 20, '#F4D38A', sw(5)) + C(58, 190, 4, '#FF6B6B', NS) + C(70, 186, 4, '#5C7CFA', NS) + C(80, 194, 4, '#69DB7C', NS) + tube('M166 190 L 190 152', 4, '#A86B43') + C(192, 148, 5, '#FF6B6B', sw(3)) }));
save('gasu', person({ hairBack: HAIR.longBack('#B197FC'), hairFront: HAIR.fringe('#9775FA'), outfit: '#FFD43B', outfit2: '#4A3E5C', mouth: 'open',
  armR: 'M152 148 C 158 136 150 124 140 120',
  hold: tube('M142 120 L 132 132', 6, '#4A3E5C') + C(136, 114, 9, '#ADB5BD', sw(4)),
  over: C(104, 164, 3, '#fff', NS) + C(132, 186, 3, '#fff', NS) + C(116, 194, 3, '#fff', NS),
  face: P('M190 60 v -22 l 12 4 v 22 M178 64 a 6 5 0 1 0 0.1 0 M196 70 a 6 5 0 1 0 0.1 0', 'none', sw(3.5)) }));
save('ujuin', person({ outfit: '#F1F3F5', outfit2: '#F1F3F5', shoes: '#ADB5BD',
  back: C(120, 88, 62, '#E7F5FF') + R(88, 136, 64, 50, 10, '#ADB5BD'),
  over: R(104, 152, 32, 22, 4, '#74C0FC', sw(4)) + C(112, 163, 3, '#FF6B6B', NS) + C(128, 163, 3, '#69DB7C', NS),
  headTop: C(120, 88, 62, 'none', sw(7)) + P('M80 60 Q 96 40 120 38', 'none', `stroke="#fff" ${sw(6)} opacity=".8"`) }));
save('gongju', person({ hairBack: HAIR.longBack('#FFD43B'), hairFront: HAIR.fringe('#FFD43B'), outfit: '#FF9FCB',
  body: P('M88 138 C 76 170 56 200 52 212 L 188 212 C 184 200 164 170 152 138 C 142 132 98 132 88 138 Z', '#FF9FCB'),
  legs: '', headTop: P('M92 48 L 90 24 L 106 36 L 120 18 L 134 36 L 150 24 L 148 48 Z', '#FFD43B', sw(5)) + C(120, 30, 4, '#FF6B6B', NS) }));
save('wang', person({ hairFront: HAIR.side('#A86B43'), outfit: '#E8505B', outfit2: '#4A3E5C',
  body: P('M84 138 C 76 170 70 200 68 212 L 172 212 C 170 200 164 170 156 138 C 146 132 94 132 84 138 Z', '#E8505B'),
  over: P('M84 140 C 100 150 140 150 156 140 L 156 152 C 140 162 100 162 84 152 Z', '#FFFFFF', sw(5)),
  legs: '', headTop: P('M84 52 L 82 22 L 102 36 L 120 16 L 138 36 L 158 22 L 156 52 Z', '#FFD43B', sw(5)) + C(120, 30, 5, '#5C7CFA', NS),
  face: P('M96 108 C 100 132 140 132 144 108 C 136 120 104 120 96 108 Z', '#A86B43', sw(4)),
  hold: tube('M168 190 L 180 120', 5, '#FFD43B') + C(181, 114, 9, '#FF6B6B', sw(4)) }));
// 문장 주인공: 연아(일반적인 여자아이 모습, 양 갈래 머리)
save('yeona', person({ hairBack: HAIR.pigtails('#6B4B3E'), hairFront: HAIR.fringe('#6B4B3E'), outfit: '#FFD43B', outfit2: '#FFD43B', shoes: '#FF6B6B',
  body: P('M86 138 C 80 166 74 192 72 204 L 168 204 C 166 192 160 166 154 138 C 144 132 96 132 86 138 Z', '#FFD43B'),
  legs: tube('M106 202 V 214 M134 202 V 214', 10, SKIN) + E(102, 220, 13, 7, '#FF6B6B', sw(5)) + E(138, 220, 13, 7, '#FF6B6B', sw(5)),
  over: C(100, 170, 5, '#fff', NS) + C(138, 180, 5, '#fff', NS) + C(118, 192, 5, '#fff', NS),
  headTop: C(66, 60, 8, '#FF8FB8', sw(4)) + C(174, 60, 8, '#FF8FB8', sw(4)), eyeS: 0.8 }));
report();
