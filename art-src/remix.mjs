// 흉내말 그림 도우미: 이미 있는 SVG를 기울이거나 옮기고 움직임 표시를 더해 한 장으로 합친다.
import { readFileSync } from 'node:fs';
import { save, P, sw, K, OUT } from './lib.mjs';

/** 원본 SVG에서 defs와 네 그룹을 꺼내 transform을 씌우고, 움직임 표시(marks)를 detail 그룹에 더한다 */
export function remix(id, base, transform, marks, { clipSuffix = id } = {}) {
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
export const m = (d, x = '') => P(d, 'none', `stroke="${K}" ${sw(5)} stroke-linecap="round" opacity=".55" ${x}`);
export const col = (d, c, w = 5) => P(d, 'none', `stroke="${c}" ${sw(w)} stroke-linecap="round"`);
export const spark = (x, y, r = 9, c = '#FFD43B') => P(`M${x} ${y - r} Q ${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q ${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q ${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q ${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z`, c, `stroke="${K}" ${sw(3)}`);

