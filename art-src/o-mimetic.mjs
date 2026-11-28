// 흉내말: 주인공 그림(이미 있는 SVG)을 기울이거나 옮기고 움직임 표시를 더한다.
// 원본 그림의 그룹 내용을 그대로 가져와 한 장으로 합친다(같은 원본에서 나와 스타일이 같다).
import { readFileSync } from 'node:fs';
import { save, report, P, C, E, sw, K, OUT } from './lib.mjs';

/** 원본 SVG에서 defs와 네 그룹을 꺼내 transform을 씌우고, 움직임 표시(marks)를 detail 그룹에 더한다 */
function remix(id, base, transform, marks, { clipSuffix = id } = {}) {
  let src = readFileSync(`${OUT}/${base}.svg`, 'utf8');
  src = src.replace(/id="(clip|hc\d+|bc\d+)"/g, (_, n) => `id="${n}-${clipSuffix}"`).replace(/url\(#(clip|hc\d+|bc\d+)\)/g, (_, n) => `url(#${n}-${clipSuffix})`);
  const grab = name => {
    const start = src.indexOf(`<g id="${name}"`);
    if (start < 0) return '';
    const open = src.indexOf('>', start) + 1;
    let depth = 1, i = open;
    const re = /<g[\s>]|<\/g>/g; re.lastIndex = open;
    for (let mm; (mm = re.exec(src));) { depth += mm[0] === '</g>' ? -1 : 1; if (!depth) { i = mm.index; break; } }
    return src.slice(open, i);
  };
  const attrs = name => (src.match(new RegExp(`<g id="${name}"([^>]*)>`)) ?? [, ''])[1];
  const defs = (src.match(/<defs>([\s\S]*?)<\/defs>/) ?? [, ''])[1];
  const wrap = name => `<g id="${name}"${attrs(name)}><g transform="${transform}">${grab(name)}</g>${name === 'detail' ? marks : ''}</g>`;
  save(id, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs>${defs}</defs>
  ${wrap('ground').replace(`transform="${transform}"`, `transform="${transform.replace(/rotate\([^)]*\)/, '')}"`)}
  ${wrap('body')}
  ${wrap('shade')}
  ${wrap('detail')}
</svg>
`);
}
const m = (d, x = '') => P(d, 'none', `stroke="${K}" ${sw(5)} stroke-linecap="round" opacity=".55" ${x}`);
const col = (d, c, w = 5) => P(d, 'none', `stroke="${c}" ${sw(w)} stroke-linecap="round"`);
const spark = (x, y, r = 9, c = '#FFD43B') => P(`M${x} ${y - r} Q ${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q ${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q ${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q ${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z`, c, `stroke="${K}" ${sw(3)}`);

remix('kkangchung', 'tokki', 'translate(30 -10) scale(0.8)', col('M18 214 Q 46 150 74 214 Q 102 150 130 214', '#F59F00') + m('M150 214 h 30'));
remix('eonggeum', 'geobugi', 'translate(28 28) scale(0.8)', m('M14 196 h 14 M4 176 h 14') + col('M10 226 h 10 M32 226 h 10 M54 226 h 10', '#A86B43'));
remix('dwittung', 'penggwin', 'rotate(-10 120 220) translate(10 0) scale(0.92)', col('M30 96 q -12 10 0 20 M210 110 q 12 10 0 20', '#748FFC') + m('M24 214 l 10 -6 M206 214 l -10 -6'));
remix('banjjak', 'byeol', 'translate(24 24) scale(0.8)', spark(30, 40, 12) + spark(208, 50, 10) + spark(40, 196, 9, '#FFE066') + spark(206, 200, 12, '#FFE066') + spark(120, 14, 7));
remix('degul', 'gong', 'rotate(30 120 124) translate(30 20) scale(0.75)', m('M10 120 q 10 -30 30 -34 M6 160 q 14 -18 30 -20') + col('M8 222 h 60', '#ADB5BD', 4));
remix('salgeum', 'goyangi', 'translate(30 20) scale(0.78)', m('M14 222 h 8 M34 222 h 8 M54 222 h 8') + col('M20 60 l 8 8 M34 50 l 4 10', '#B197FC', 4) + C(200, 40, 3, '#B197FC', 'stroke="none"') + C(212, 30, 3, '#B197FC', 'stroke="none"'));
remix('hwolhwol', 'bidulgi', 'rotate(-14 120 120) translate(14 -10) scale(0.82)', m('M20 200 q 20 -16 40 0 M150 216 q 20 -16 40 0') + col('M18 120 q 12 -20 28 -18 M200 60 q 12 -12 24 -8', '#74C0FC'));
remix('pallang', 'nabi', 'rotate(12 120 120) translate(14 4) scale(0.8)', m('M18 180 q 16 -20 30 -6 q 14 14 28 -6', 'stroke-dasharray="2 10"') + col('M200 40 q 10 8 6 18', '#FF8FB8'));
remix('juruk', 'bi', 'translate(0 -14)', col('M40 150 l -8 30 M80 196 l -8 30 M128 176 l -8 30 M176 160 l -8 30 M206 200 l -6 24 M102 226 l -4 12', '#4DABF7', 6));
remix('kulkul', 'jada', 'translate(0 0)', col('M30 70 q 16 -16 32 0 M24 100 q 12 -12 24 0', '#748FFC'));
remix('kkulkkeok', 'masida', 'translate(0 0)', col('M24 120 q 10 -8 20 0 M20 146 q 10 -8 20 0', '#74C0FC') + C(36, 80, 6, '#E7F5FF', `stroke="${K}" ${sw(3)}`));
remix('nyamnyam', 'meokda', 'translate(0 0)', col('M200 120 q 10 -10 20 0 M206 146 q 8 -8 16 0', '#FF8FB8') + spark(30, 60, 8, '#FFD43B'));
report();
