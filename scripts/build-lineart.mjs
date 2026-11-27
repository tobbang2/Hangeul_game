// 단일 원본 SVG(src/assets/art/words/*.svg)에서 색칠용 선화를 자동 생성한다.
// 규칙: #ground·#shade 제거 / #body의 채움은 흰색 / .tube의 두 번째(색) 선은 흰색 / #detail의 반투명 장식 제거
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';

const SRC = process.argv[2] ?? 'src/assets/art/words';
const OUT = process.argv[3] ?? 'generated/lineart';
mkdirSync(OUT, { recursive: true });

const byId = (doc, id) => Array.from(doc.getElementsByTagName('g')).find(g => g.getAttribute('id') === id);
const walk = (el, fn) => { fn(el); Array.from(el.childNodes).forEach(c => c.nodeType === 1 && walk(c, fn)); };

for (const f of readdirSync(SRC).filter(n => n.endsWith('.svg'))) {
  const doc = new DOMParser().parseFromString(readFileSync(join(SRC, f), 'utf8'), 'image/svg+xml');
  ['ground', 'shade'].forEach(id => { const g = byId(doc, id); g && g.parentNode.removeChild(g); });
  const body = byId(doc, 'body');
  if (body) walk(body, el => {
    if (el.tagName === 'g' && el.getAttribute('class') === 'tube') {
      const paths = Array.from(el.getElementsByTagName('path'));
      paths.slice(1).forEach(p => p.setAttribute('stroke', '#FFFFFF'));
      return;
    }
    const fill = el.getAttribute('fill');
    if (fill && fill !== 'none' && el.tagName !== 'g') el.setAttribute('fill', '#FFFFFF');
  });
  const detail = byId(doc, 'detail');
  if (detail) walk(detail, el => {
    const op = parseFloat(el.getAttribute('opacity') ?? '1');
    const fill = el.getAttribute('fill');
    if (op < 1 && fill && fill !== 'none') el.parentNode.removeChild(el);
  });
  writeFileSync(join(OUT, f), new XMLSerializer().serializeToString(doc));
}
console.log('lineart done');
