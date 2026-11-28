// 몸: 마스코트 강아지 + 해당 부분에 노란 동그라미 표시
import { svg, save, report, E, C, P, sw, ground, rot } from './lib.mjs';
import { dog } from './dog.mjs';

const ring = (x, y, rx, ry = rx, a = 0) =>
  E(x, y, rx, ry, '#FFE066', `stroke="none" opacity=".35" ${a ? rot(a, x, y) : ''}`) +
  E(x, y, rx, ry, 'none', `stroke="#F59F00" ${sw(6)} stroke-dasharray="10 8" ${a ? rot(a, x, y) : ''}`);
const spark = (x, y) => P(`M${x} ${y - 10} Q ${x + 2} ${y - 2} ${x + 10} ${y} Q ${x + 2} ${y + 2} ${x} ${y + 10} Q ${x - 2} ${y + 2} ${x - 10} ${y} Q ${x - 2} ${y - 2} ${x} ${y - 10} Z`, '#FFD43B', sw(3.5));

function part(id, o, mark) {
  const d = dog(o);
  save(id, svg({ ground: ground(66, 226), defs: d.defs, body: d.body, detail: mark }));
}
part('nun-eye', { eyes: 'wide' }, ring(98, 92, 20, 16) + ring(142, 92, 20, 16) + spark(200, 50));
part('ko', {}, ring(120, 107, 22, 16) + spark(196, 52));
part('ip', { mouth: 'open' }, ring(120, 127, 26, 20) + spark(196, 60));
part('gwi', {}, ring(52, 92, 20, 40) + ring(188, 92, 20, 40));
part('son', { armR: -150, armsFront: true, eyes: 'happy', mouth: 'open' }, ring(171, 128, 20) + spark(208, 96));
part('bal', { footR: [10, -10] }, ring(98, 208, 24, 16) + ring(150, 200, 24, 16));
part('meori', {}, ring(120, 52, 62, 30) + spark(206, 30));
part('bae-belly', {}, ring(120, 178, 30, 30) + spark(184, 150));
part('pal', { armL: 90, armR: -90, armsFront: true, eyes: 'happy' }, ring(64, 156, 30, 14) + ring(176, 156, 30, 14));
part('dari', { footL: [-6, 0], footR: [6, 0] }, ring(96, 206, 22, 22) + ring(144, 206, 22, 22));
part('kkori', { headTilt: -6 }, ring(176, 152, 22, 28, 20) + P('M200 112 q 8 -8 16 -4 M204 124 q 10 -4 16 2', 'none', `${sw(4)} opacity=".6"`));
part('eolgul', { eyes: 'happy', mouth: 'open' }, ring(120, 98, 70, 58) + spark(206, 40) + spark(30, 170));
report();
