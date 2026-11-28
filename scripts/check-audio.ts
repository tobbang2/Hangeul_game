// 녹음 묶음 점검: 앱이 쓰는 모든 문장에 녹음이 있는가, 묶음 범위가 올바른가. npm run audio:check
import { readFileSync, statSync } from 'node:fs';
import { WORD_DATA } from '../src/content/wordData';
import { allLines, norm } from '../src/audio/lines';
const pack = JSON.parse(readFileSync('public/audio/pack.json', 'utf8')) as { files: string[]; clips: Record<string, [number, number, number]> };
const sizes = pack.files.map(f => statSync(`public/audio/${f}`).size);
const keys = new Map(Object.keys(pack.clips).map(k => [norm(k), k]));
const lines = allLines(WORD_DATA);
const missing = lines.filter(l => !keys.has(norm(l.text)));
const bad = Object.entries(pack.clips).filter(([, [f, o, n]]) => !(f < sizes.length && o >= 0 && n > 0 && o + n <= sizes[f]));
const unused = Object.keys(pack.clips).filter(k => !lines.some(l => norm(l.text) === norm(k)));
console.log(`필요 ${lines.length} · 녹음 ${Object.keys(pack.clips).length} · 빠짐 ${missing.length} · 범위 오류 ${bad.length} · 안 쓰는 녹음 ${unused.length}`);
missing.slice(0, 20).forEach(l => console.log('빠짐:', l.kind, l.text));
process.exit(missing.length || bad.length ? 1 : 0);
